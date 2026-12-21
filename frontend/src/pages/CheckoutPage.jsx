import axios from "axios";
import { BACKEND_URL } from "../constants/constants";
import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { stripePromise } from "../stripe";
import DeliveryDateComponent from "../components/DeliveryDate";
import DeliveryTimeComponent from "../components/DeliveryTime";
import CostumerInfo from "../components/CostumerInfo";
import Navigation from "../components/Navbar/Navigation";
import Footer from "../components/Footer/Footer";
import DeliveryForm from "../components/DeliveryAddress";
import Terms from "../components/Modal/Terms";
import TipSelector from "../components/TipSelector";
import VerificationModal from "../components/RewardsVerificationModal/RewardsVerificationModal";


import { pushToDataLayer } from "../analytics/gtmEvents";
import { CartContext } from "../Cartcontext/CartContext";
import CustomerMessage from "../components/CustomerMessage";
// Cart Context

const client = import.meta.env.VITE_CLIENT;

const Checkout = () => {
  const navigate = useNavigate();
  const { cartItems, cartTotal, discount, finalCartTotal, coupon, setCoupon } =
    useContext(CartContext);
    const orderType = cartItems[0]?.orderType;
  const [couponInput, setCouponInput] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState("");
  const [deliveryInfo, setDeliveryInfo] = useState(null);
const [fulfillmentMethod, setFulfillmentMethod] = useState("delivery");
  const [showTerms, setShowTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedTip, setSelectedTip] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [customerMessage, setCustomerMessage] = useState("");


const [customerInfoTracked, setCustomerInfoTracked] = useState(false);
const [datetimeTracked, setDatetimeTracked] = useState(false);
// Rewards account and redemption selection
  const [rewardsAccount, setRewardsAccount] = useState(null);
  const [useRewards, setUseRewards] = useState(false);
// Guest / Rewards member checkout
const [isCheckingRewards, setIsCheckingRewards] = useState(true);
const [checkoutMode, setCheckoutMode] = useState(null);
const [showRewardsModal, setShowRewardsModal] = useState(false);



const taxRate = 0.08;

const availableRewards = Number(rewardsAccount?.rewardsBalance || 0);

// Rewards cannot exceed the discounted food subtotal.
const rewardsToApply = useRewards
  ? Math.min(availableRewards, finalCartTotal)
  : 0;

const discountedSubtotal = finalCartTotal - rewardsToApply;

const tax = finalCartTotal * taxRate;

const deliveryFee =
  fulfillmentMethod === "pickup" ? 0 : deliveryInfo?.fee || 0;
const total =
  discountedSubtotal + tax + deliveryFee + (selectedTip || 0);

// Check whether the customer has a signed-in rewards session.
useEffect(() => {
  const loadRewardsAccount = async () => {
    try {
      const response = await axios.get(
        `${BACKEND_URL}/api/${client}/rewards/me`,
        { withCredentials: true }
      );

      setRewardsAccount(response.data);
    } catch (error) {
      setRewardsAccount(null);
    } finally {
      setIsCheckingRewards(false);
    }
  };

  loadRewardsAccount();
}, []);

// Reload the rewards account after successful email verification.
const handleRewardsVerified = async () => {
  try {
    const response = await axios.get(
      `${BACKEND_URL}/api/${client}/rewards/me`,
      { withCredentials: true }
    );

    setRewardsAccount(response.data);
    setCheckoutMode("member");
  } catch (error) {
    console.error("Unable to load rewards account:", error);
    setRewardsAccount(null);
  }
};


// Automatically fill customer information for signed-in rewards members.
useEffect(() => {
  if (rewardsAccount) {
    setCustomerName(rewardsAccount.customerName || "");
    setCustomerEmail(rewardsAccount.customerEmail || "");
  }
}, [rewardsAccount]);

  useEffect(() => {
    stripePromise.then(() => {
      console.log("✅ Stripe.js has started downloading in the background");
    });
    window.scrollTo(0, 0);
  }, []);


 // ✅ GA4 checkout_customer_info
useEffect(() => {
  if (
    customerInfoTracked ||
    !customerName.trim() ||
    !customerEmail.trim() ||
    !customerPhone.trim() ||
    cartItems.length === 0
  ) {
    return;
  }

  pushToDataLayer("checkout_customer_info", {
    event: "checkout_customer_info",
    ecommerce: {
      currency: "USD",
      value: cartTotal,
      items: cartItems.map((item) => ({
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

  console.log("👤 GA4 checkout_customer_info");

  setCustomerInfoTracked(true);
}, [
  customerName,
  customerEmail,
  customerPhone,
  customerInfoTracked,
  cartItems,
  cartTotal,
]);

  // ✅ GA4 checkout_datetime
useEffect(() => {
  if (
    orderType === "monday" ||
    !selectedDate ||
    !selectedTime ||
    datetimeTracked ||
    cartItems.length === 0
  ) {
    return;
  }

  pushToDataLayer("checkout_datetime", {
    event: "checkout_datetime",
    ecommerce: {
      currency: "USD",
      value: total,
      items: cartItems.map((item) => ({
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
    delivery_date: selectedDate.toDateString(),
    delivery_time: selectedTime,
  });

  console.log("📅 GA4 checkout_datetime:", {
    date: selectedDate.toDateString(),
    time: selectedTime,
  });

  setDatetimeTracked(true);
}, [
  selectedDate,
  selectedTime,
  orderType,
  datetimeTracked,
  cartItems,
  total,
]);


  const generateOrderNumber = () => {
   
    const randomString = Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase();
    return `TML-${timestamp}-${randomString}`;
  };

   const timestamp = Date.now();
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

   if (
  !customerName ||
  !customerEmail ||
  !customerPhone ||
  !selectedDate ||
  !selectedTime ||
  (fulfillmentMethod === "delivery" && !deliveryInfo)
) {
  alert("Please fill in all fields.");
  return;
}

    if (cartItems.length === 0) {
      alert("Your cart is empty.");
      return;
    }

   
    const orderNumber = generateOrderNumber();
    setIsSubmitting(true);

    console.log("CHECKOUT deliveryInfo:", deliveryInfo);

const now = new Date();

    const orderData = {
      orderNumber,
      items: cartItems,
      subtotal: finalCartTotal,
      discount, // amount discounted
      coupon,
      tax,
      tip: selectedTip || 0,
      deliveryFee,
      total,
      customerName,
      customerEmail,
      customerPhone,
     orderType,
     fulfillmentMethod,
      deliveryDate:
    orderType === "monday"
      ? now.toDateString()
      : selectedDate.toDateString(),

  deliveryTime:
    orderType === "monday"
      ? now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : selectedTime,
      deliveryAddress:
  fulfillmentMethod === "delivery" ? deliveryInfo : null,
      customerMessage: customerMessage,
         // Rricura Rewards
  useRewards,
  rewardsRedeemed: rewardsToApply,
  discountedSubtotal,
    };



    // ✅ GA4 add_payment_info (right before sending them to Stripe)
    pushToDataLayer("add_payment_info", {
      event: "add_payment_info",
      ecommerce: {
        currency: "USD",
        value: total,
        payment_type: "Stripe Card", // 👈 You can hardcode or make dynamic if you add PayPal, etc.
        items: cartItems.map((item) => ({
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

    navigate("/payment-page", { state: { orderData } });
  };
  
  
useEffect(() => {
  if (orderType === "monday") {
    const now = new Date();

    setSelectedDate(now); // ✅ correct state

    const time = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setSelectedTime(time); // ✅ correct state
  }
}, [orderType]);

  const getItemDescription = (item) => {
    if (item.filling) {
      let description = `${item.filling} tamale`;
      if (item.wrapper) description += ` - ${item.wrapper}`;
      if (item.sauce && item.sauce !== "None")
        description += ` - ${item.sauce} sauce`;
      if (item.vegOil) description += " - Veggie Oil";
      if (item.fruit) description += " - with Fruit";
      return description;
    }
    if (item.name) return item.name;
    return "Custom item";
  };

  const handleFeeCalculated = (info) => {
    setDeliveryInfo(info);

    if (info) {
      // ✅ GA4 add_shipping_info
      pushToDataLayer("add_shipping_info", {
        event: "add_shipping_info",
        ecommerce: {
          currency: "USD",
          value: cartTotal + info.fee, // subtotal + delivery fee
          shipping_tier:
            info.fee === 5 ? "Standard (0-7 miles)" : "Extended (7-12 miles)",
          items: cartItems.map((item) => ({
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
    }
  };

  const applyCoupon = () => {
    if (couponInput === "FIRST10") {
      setCoupon("FIRST10");
      setCouponError("");
    } else {
      setCoupon(null);
      setCouponError("Invalid code 😢");
      () => setCouponError(""), 3000;
    }
  };

  return (
    <div className="checkout-page">
      <Navigation />
      <form onSubmit={handleSubmit} className="checkout-form">
        <span onClick={() => navigate(-1)} className="back-button">
          ⬅ Back
        </span>

        <h2 className="page-title">CHECKOUT</h2>

{/* GUEST OR REWARDS MEMBER CHECKOUT */}

{isCheckingRewards ? (
  <p>Checking your rewards account...</p>
) : !rewardsAccount && checkoutMode !== "guest" ? (
  <div className="checkout-account-choice">
    <h3>How would you like to check out?</h3>

    <p>
      Sign in or create a Rricura Rewards account to access your rewards.
      You can also continue as a guest.
    </p>

    <div className="checkout-account-choice-buttons">
      <button
        type="button"
        onClick={() => setCheckoutMode("guest")}
      >
        CHECKOUT AS GUEST
      </button>

      <button
        type="button"
        onClick={() => setShowRewardsModal(true)}
      >
        LOG IN / SIGN UP
      </button>
    </div>
  </div>
) : (
  rewardsAccount && (
    <div className="checkout-rewards-status">
      <p>
        Welcome back to Rricura Rewards!
      </p>

      <p>
        Your rewards balance: $
        {Number(rewardsAccount.rewardsBalance || 0).toFixed(2)}
      </p>
    </div>
  )
)}

{/* SHOW REGULAR CHECKOUT AFTER GUEST SELECTION OR MEMBER SIGN-IN */}

{!isCheckingRewards && (rewardsAccount || checkoutMode === "guest") && (
  <div className="form-container">

          <div className="left-container">
            {/* DELIVERY OR PICKUP SELECTION */}
<div className="fulfillment-selection">
  <h3>How would you like to receive your order?</h3>

  <button
    type="button"
    onClick={() => {
      setFulfillmentMethod("delivery");
      setDeliveryInfo(null);
    }}
  >
    Delivery
  </button>

  <button
    type="button"
    onClick={() => {
      setFulfillmentMethod("pickup");
      setDeliveryInfo({ fee: 0 });
    }}
  >
    Free Pickup
  </button>
</div>
            <div className="subtotal-summary">
              <h2>Order Summary 🤤</h2>
              {cartItems.map((item, i) => (
                <p key={i}>
                  {item.quantity} {getItemDescription(item)} – $
                  {(item.price * item.quantity).toFixed(2)}
                </p>
              ))}
              <h2>Subtotal: ${cartTotal.toFixed(2)}</h2>

             

              {/* ✅ Promo Code Section */}
              <div className="promo-code">
                <input
                  type="text"
                  placeholder="Promo code"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                />
                <button type="button" onClick={applyCoupon}>
                  Apply
                </button>
              </div>

              {/* ✅ Discount message if valid */}
              {discount > 0 && (
                <p className="discount-msg" style={{ color: "green" }}>
                  Discount: -${discount.toFixed(2)}
                </p>
              )}

              {/* ✅ Discounted subtotal if coupon applied */}
              {coupon === "FIRST10" && discount > 0 && (
                <h2>Discounted Subtotal: ${finalCartTotal.toFixed(2)}</h2>
              )}

              {/* ✅ Error message if invalid */}
              {couponError && (
                <p className="error-msg" style={{ color: "red" }}>
                  {couponError}
                </p>
              )}
            </div>

            <CostumerInfo
              customerName={customerName}
              setCustomerName={setCustomerName}
              customerEmail={customerEmail}
              setCustomerEmail={setCustomerEmail}
              customerPhone={customerPhone}
              setCustomerPhone={setCustomerPhone}
            />
          </div>

          <div className="right-container">

            {orderType !== "monday" && (
  <>     
 
            <DeliveryDateComponent onDateSelect={setSelectedDate} />
            <DeliveryTimeComponent
              selectedTime={selectedTime}
              onTimeSelect={setSelectedTime}
            />
</>
)}
 {orderType === "monday" && (
   <div className="auto-delivery-info">
  <h3> Delivery Time</h3>
    <p className="order-time">
     🕒 {selectedDate ? selectedDate.toLocaleDateString() : ""} ASAP
    </p>
    </div>
  )}

     {fulfillmentMethod === "delivery" ? (
  <DeliveryForm onFeeCalculated={handleFeeCalculated} />
) : (
  <div className="pickup-info">
    <h3>Free Pickup</h3>
    <p style={{ color: "var(--brand-primary)", fontWeight: "bold",border: "1px solid var(--brand-primary)", padding: "10px", borderRadius: "5px" , backgroundColor: "yellow"}}>
      3446 Buford Hwy , Brookhaven, GA 30329
    </p>
  </div>
)}

         
<div className="price-breakdown">
    {/* RRICURA REWARDS */}
  {rewardsAccount && Number(rewardsAccount.rewardsBalance) > 0 && (
    <div className="checkout-rewards-option">
      <label>
        <input
          type="checkbox"
          checked={useRewards}
          onChange={(e) => setUseRewards(e.target.checked)}
        />
        {" "}Use my Rricura Rewards
      </label>

      <p>
        Balance: $
        {Number(rewardsAccount.rewardsBalance).toFixed(2)}
      </p>

      {useRewards && (
        <p>
          Your available rewards.
        </p>
      )}
    </div>
  )}

  <p>
    <strong>Subtotal: ${finalCartTotal.toFixed(2)}</strong>
  </p>


  {/* REWARDS DEDUCTION */}
  {useRewards && rewardsToApply > 0 && (
    <p className="discount-msg" style={{ color: "green" }}>
      <strong>
        Rricura Rewards: -${rewardsToApply.toFixed(2)}
      </strong>
    </p>
  )}

  {useRewards && (
    <p>
      <strong>
        Discounted Subtotal: ${discountedSubtotal.toFixed(2)}
      </strong>
    </p>
  )}

  <p>
    <strong>Tax: ${tax.toFixed(2)}</strong>
  </p>

  <p>
  <strong>
    Delivery Fee:{" "}
    {fulfillmentMethod === "pickup"
      ? "$0.00"
      : deliveryInfo?.fee != null
      ? `$${deliveryInfo.fee.toFixed(2)}`
      : "To be calculated"}
  </strong>
</p>

  {selectedTip > 0 && (
    <p>
      <strong>Tip: ${selectedTip.toFixed(2)}</strong>
    </p>
  )}

  <h2>
    <strong>Total: ${total.toFixed(2)}</strong>
  </h2>

  <br />

  <TipSelector
    subtotal={discountedSubtotal}
    onTipChange={setSelectedTip}
  />

  <CustomerMessage
    customerMessage={customerMessage}
    setCustomerMessage={setCustomerMessage}
  />
</div>


            <div>
              <label>
                <input type="checkbox" required /> I have read and agree to the{" "}
                <span
                  onClick={() => setShowTerms(true)}
                  style={{
                    textDecoration: "underline",
                    color: "blue",
                    cursor: "pointer",
                  }}
                >
                  Terms & Conditions
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={
                isSubmitting || cartItems.every((item) => item.quantity === 0)
              }
              className={`submit-button ${isSubmitting ? "disabled" : ""}`}
            >
              {isSubmitting ? "Submitting..." : "Proceed to Payment"}
            </button>
          </div>
        </div>
)}

        {showTerms && <Terms onClose={() => setShowTerms(false)} />}
      </form>

       <VerificationModal
        isOpen={showRewardsModal}
        onClose={() => setShowRewardsModal(false)}
        onVerified={handleRewardsVerified}
      />
      <Footer />
    </div>
  );
};

export default Checkout;