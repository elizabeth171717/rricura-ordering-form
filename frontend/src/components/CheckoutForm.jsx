
import { useState, useContext } from "react";

import {
  useStripe,
  useElements,
  PaymentElement,
} from "@stripe/react-stripe-js";

import axios from "axios";
import { BACKEND_URL } from "../constants/constants";
import { CartContext } from "../Cartcontext/CartContext";
import { pushToDataLayer } from "../analytics/gtmEvents";

console.log("📦 Backend URL:", BACKEND_URL);

const client = import.meta.env.VITE_CLIENT;
console.log("🏷️ Client tenant:", client);

const CheckoutForm = ({
  orderData,
  navigate,
  rewardsRedeemed = 0,
}) => {
  const stripe = useStripe();
  const elements = useElements();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const { clearCart } = useContext(CartContext);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements || loading) return;

    setLoading(true);
    setMessage("");

    // GA4 payment_attempt
    pushToDataLayer("payment_attempt", {
      event: "payment_attempt",
      ecommerce: {
        currency: "USD",
        value: orderData.total,
        items: orderData.items.map((item) => ({
          item_id: item.id,
          item_name: item.name || item.filling,
          item_category: item.type,
          price: item.price,
          quantity: item.quantity,
          wrapper: item.wrapper || undefined,
          sauce: item.sauce || undefined,
          size: item.size || undefined,
        })),
      },
      payment_type: "Stripe Card",
    });

    console.log("💳 GA4 payment_attempt:", orderData);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: window.location.origin + "/thank-you",
      },
      redirect: "if_required",
    });

    // GA4 payment_failed
    if (error) {
      pushToDataLayer("payment_failed", {
        event: "payment_failed",
        ecommerce: {
          currency: "USD",
          value: orderData.total,
          items: orderData.items.map((item) => ({
            item_id: item.id,
            item_name: item.name || item.filling,
            item_category: item.type,
            price: item.price,
            quantity: item.quantity,
            wrapper: item.wrapper || undefined,
            sauce: item.sauce || undefined,
            size: item.size || undefined,
          })),
        },
        payment_type: "Stripe Card",
        error_type: error.type,
        error_code: error.code || undefined,
      });

      console.log("❌ GA4 payment_failed:", {
        message: error.message,
        type: error.type,
        code: error.code,
      });

      setMessage(error.message);
      setLoading(false);
    } else if (paymentIntent && paymentIntent.status === "succeeded") {
      try {
        const paymentUrl = orderData.useRewards
          ? `${BACKEND_URL}/api/${client}/rewards/payment`
          : `${BACKEND_URL}/api/${client}/payment`;

        const response = await axios.post(
          paymentUrl,
          {
            paymentIntentId: paymentIntent.id,
            orderData,
          },
          orderData.useRewards
            ? { withCredentials: true }
            : {}
        );

        const rewards = response.data.rewards;

        console.log("🎁 Rricura Rewards received:", rewards);

        clearCart();

        navigate("/thank-you", {
          state: {
            orderData,
            rewards,
          },
        });
      } catch (error) {
        console.error("Error submitting order:", error);

        setMessage(
          error.response?.data?.message ||
          "Payment succeeded, but order processing failed. Please contact us."
        );
      } finally {
        setLoading(false);
      }
    } else {
      setMessage("Payment has not been completed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />

      {message && <div className="text-red-600">{message}</div>}

      <button
        type="submit"
        disabled={!stripe || loading}
        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
      >
        {loading ? "Processing..." : "Pay Now"}
      </button>
    </form>
  );
};

export default CheckoutForm;
