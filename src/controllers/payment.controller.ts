import type { Request, Response } from "express";
import mongoose from "mongoose";
import stripe from "../config/stripe.js";
import Order from "../models/Order.js";
import Batch from "../models/Batch.js";
import Payment from "../models/Payment.js";

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

export async function createCheckoutSession(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const orderId = req.params.orderId;

    if (typeof orderId !== "string" || !mongoose.isValidObjectId(orderId)) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
      return;
    }

    const order = await Order.findOne({
      _id: orderId,
      buyerEmail: req.user?.email,
      paymentStatus: "unpaid",
      status: "pending",
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Pending order not found",
      });
      return;
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: order.buyerEmail,
      line_items: [
        {
          price_data: {
            currency: "bdt",
            product_data: {
              name: order.batchTitle,
              description: `${order.cropName} - ${order.quantityKg} kg`,
            },
            unit_amount: Math.round(order.totalAmount * 100),
          },
          quantity: 1,
        },
      ],
      metadata: {
        orderId: order._id.toString(),
        tranId: order.tranId,
      },
      success_url: `${CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${CLIENT_URL}/payment/cancel?order_id=${order._id}`,
    });

    res.status(200).json({
      success: true,
      message: "Stripe Checkout session created",
      data: {
        sessionId: checkoutSession.id,
        url: checkoutSession.url,
      },
    });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to start checkout",
    });
  }
}

export async function stripeWebhook(
  req: Request,
  res: Response,
): Promise<void> {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    res.status(400).send("Missing Stripe signature or webhook secret");
    return;
  }

  let event: ReturnType<typeof stripe.webhooks.constructEvent>;

  try {
    event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature error:", error);
    res.status(400).send("Invalid webhook signature");
    return;
  }

  try {
    if (event.type === "checkout.session.completed") {
      const checkoutSession = event.data.object;

      if (checkoutSession.payment_status !== "paid") {
        res.status(200).json({ received: true });
        return;
      }

      const orderId = checkoutSession.metadata?.orderId;
      const tranId = checkoutSession.metadata?.tranId;

      if (!orderId || !tranId) {
        res.status(400).send("Missing order information");
        return;
      }

      const order = await Order.findOne({
        _id: orderId,
        tranId,
      });

      if (!order) {
        res.status(404).send("Order not found");
        return;
      }

      const expectedAmount = Math.round(order.totalAmount * 100);

      if (
        checkoutSession.amount_total !== expectedAmount ||
        checkoutSession.currency !== "bdt"
      ) {
        res.status(400).send("Payment amount or currency mismatch");
        return;
      }

      if (order.paymentStatus === "paid") {
        res.status(200).json({ received: true });
        return;
      }

      const mongoSession = await mongoose.startSession();

      try {
        await mongoSession.withTransaction(async () => {
          const updatedOrder = await Order.findOneAndUpdate(
            {
              _id: order._id,
              paymentStatus: "unpaid",
              status: "pending",
            },
            {
              $set: {
                paymentStatus: "paid",
                status: "confirmed",
              },
            },
            {
              new: true,
              session: mongoSession,
            },
          );

          if (!updatedOrder) {
            const currentOrder = await Order.findById(order._id).session(
              mongoSession,
            );

            if (currentOrder?.paymentStatus === "paid") {
              return;
            }

            throw new Error("Order could not be confirmed");
          }

          const updatedBatch = await Batch.findOneAndUpdate(
            {
              _id: updatedOrder.batchId,
              status: "open",
              availableKg: { $gte: updatedOrder.quantityKg },
            },
            {
              $inc: {
                availableKg: -updatedOrder.quantityKg,
              },
            },
            {
              new: true,
              session: mongoSession,
            },
          );

          if (!updatedBatch) {
            throw new Error("Insufficient batch inventory");
          }

          const paymentIntentId =
            typeof checkoutSession.payment_intent === "string"
              ? checkoutSession.payment_intent
              : checkoutSession.payment_intent?.id || "";

          await Payment.create(
            [
              {
                orderId: updatedOrder._id,
                batchId: updatedOrder.batchId,
                tranId: updatedOrder.tranId,
                stripeSessionId: checkoutSession.id,
                stripePaymentIntentId: paymentIntentId,
                amount: updatedOrder.totalAmount,
                currency: "BDT",
                status: "VALID",
                cardType: "Stripe",
                buyerEmail: updatedOrder.buyerEmail,
                operatorEmail: updatedOrder.operatorEmail,
                cropName: updatedOrder.cropName,
              },
            ],
            { session: mongoSession },
          );
        });
      } finally {
        await mongoSession.endSession();
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);
    res.status(500).send("Webhook processing failed");
  }
}
