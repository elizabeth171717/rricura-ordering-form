
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import Navigation from "../components/Navbar/Navigation";
import { Elements } from "@stripe/react-stripe-js";
import { stripePromise } from "../stripe";
import CheckoutForm from "../components/CheckoutForm";
import axios from "axios";
import { pushToDataLayer } from "../analytics/gtmEvents";
import { BACKEND_URL } from "../constants/constants";

console.log("📦 Backend URL:", BACKEND_URL);

const client = import.meta.env.VITE_CLIENT;

const PaymentPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const { orderData } = location.state || {};

  const [clientSecret, setClientSecret] = useState("");
  const [amountToPay, setAmountToPay] = useState(null);
  const [rewardsRedeemed, setRewardsRedeemed] = useState(0);
  const [paymentError, setPaymentError] = useState("");

  // GA4 view_payment
  useEffect(() => {
    if (!orderData || !orderData.total || !orderData.items?.length) {
      return;
    }

    pushToDataLayer("view_payment", {
      event: "view_payment",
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
    });

    console.log("💳 GA4 view_payment:", orderData);
  }, [orderData]);

  useEffect(() => {
    if (!orderData?.total || !orderData?.customerEmail) {
      return;
    }

    const createIntent = async () => {
      try {
        let response;

        if (orderData.useRewards) {
          // Signed-in customer using rewards
          response = await axios.post(
            `${BACKEND_URL}/api/${client}/rewards/create-payment-intent`,
            {
              total: orderData.total,
              eligibleSubtotal: orderData.subtotal,
              orderNumber: orderData.orderNumber,
              customerEmail: orderData.customerEmail,
            },
            { withCredentials: true }
          );

          setRewardsRedeemed(
            Number(response.data.rewardsRedeemed || 0)
          );

          setAmountToPay(Number(response.data.amountToPay));
        } else {
          // Existing guest / regular checkout
          response = await axios.post(
            `${BACKEND_URL}/api/${client}/create-payment-intent`,
            {
              total: orderData.total,
              customerEmail: orderData.customerEmail,
            }
          );

          setAmountToPay(orderData.total);
        }

        setClientSecret(response.data.clientSecret);
      } catch (error) {
        console.error("Error getting Stripe clientSecret:", error);

        setPaymentError(
          error.response?.data?.message ||
          "Unable to prepare your payment. Please go back and try again."
        );
      }
    };

    createIntent();
  }, [orderData]);

  if (!orderData) {
    return <div>Invalid order. Please go back and try again.</div>;
  }

  if (paymentError) {
    return (
      <div className="paymentPage-container">
        <Navigation />
        <p style={{ color: "red", textAlign: "center", marginTop: "2rem" }}>
          {paymentError}
        </p>
        <button onClick={() => navigate(-1)}>Go Back</button>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="paymentPage-container">
        <Navigation />
        <p style={{ textAlign: "center", marginTop: "2rem" }}>
          Proceeding to payment…
        </p>
      </div>
    );
  }

  return (
    <div className="paymentPage-container">
      <Navigation />

      <span onClick={() => navigate(-1)} className="back-button">
        ⬅ Back
      </span>

      <h2 className="page-title">PAYMENT PAGE</h2>

      <div className="payment-wrapper">
        <div className="total">
          You're paying{" "}
          <span className="font-semibold">
            ${Number(amountToPay).toFixed(2)}
          </span>{" "}
          for your order.
        </div>

        {rewardsRedeemed > 0 && (
          <p className="payment-rewards">
            Rricura Rewards applied: -${rewardsRedeemed.toFixed(2)}
          </p>
        )}

        <Elements stripe={stripePromise} options={{ clientSecret }}>
          <CheckoutForm
            orderData={orderData}
            navigate={navigate}
            rewardsRedeemed={rewardsRedeemed}
          />
        </Elements>
      </div>
    </div>
  );
};

export default PaymentPage;
