
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { BACKEND_URL } from "../../constants/constants";
import Navigation from "../../components/Navbar/Navigation";
import "./CustomerRewardsPage.css";

const CustomerRewardsPage = () => {
  const navigate = useNavigate();

  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState({});

  const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });

  const toggleOrderDetails = (id) => {
    setExpandedOrders((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  useEffect(() => {
    const loadRewardsAccount = async () => {
      try {
        const response = await axios.get(
          `${BACKEND_URL}/api/rricura/rewards/me`,
          { withCredentials: true }
        );

        setAccount(response.data);
      } catch (error) {
        if (error.response?.status === 401) {
          navigate("/rewards", { replace: true });
        } else {
          setError(
            "Unable to load your rewards account. Please try again."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    loadRewardsAccount();
  }, [navigate]);

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);

      await axios.post(
        `${BACKEND_URL}/api/rricura/rewards/logout`,
        {},
        { withCredentials: true }
      );

      navigate("/rewards", { replace: true });
    } catch (error) {
      setError("Unable to sign out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  // Group transactions by order number so each purchase appears once.
  const groupedOrders = Object.values(
    (account?.transactions || []).reduce((groups, transaction, index) => {
      const orderNumber =
        transaction.orderNumber ||
        transaction.order?.orderNumber;

      const key =
        orderNumber ||
        transaction._id ||
        `transaction-${index}`;

      if (!groups[key]) {
        groups[key] = {
          id: key,
          orderNumber,
          order: null,
          transactions: [],
        };
      }

      if (transaction.order) {
        groups[key].order = transaction.order;
      }

      groups[key].transactions.push(transaction);

      return groups;
    }, {})
  );

  if (loading) {
    return (
      <div className="customer-rewards-page">
        <Navigation />
        <main className="customer-rewards-container">
          <p>Loading your rewards...</p>
        </main>
      </div>
    );
  }

  if (error && !account) {
    return (
      <div className="customer-rewards-page">
        <Navigation />
        <main className="customer-rewards-container">
          <p>{error}</p>
          <Link to="/rewards">RETURN TO SIGN IN</Link>
        </main>
      </div>
    );
  }

  if (!account) return null;

  return (
    <div className="customer-rewards-page">
      <Navigation />

      <main className="customer-rewards-container">
        {error && <p className="rewards-error">{error}</p>}

        {/* AVAILABLE REWARDS */}
        <section className="customer-rewards-balance">
            <h2>{account.customerName} Rewards account</h2>
          
          <h3 className="available-rewards">AVAILABLE REWARDS {formatMoney(account.rewardsBalance)}</h3>
          <span>
            Ready to use on your next qualifying order
          </span>
        </section>

        {/* LIFETIME SUMMARY */}
        <section className="customer-rewards-summary">
          <div className="customer-rewards-stat">
            <p>LIFETIME EARNED</p>
            <h3>{formatMoney(account.lifetimeEarned)}</h3>
          </div>

          <div className="customer-rewards-stat">
            <p>LIFETIME REDEEMED</p>
            <h3>{formatMoney(account.lifetimeRedeemed)}</h3>
          </div>
        </section>

        {/* ORDER HISTORY */}
        <section className="customer-rewards-activity">
          <div className="customer-rewards-activity-heading">
            <h2>Rewards Activity</h2>
            <span>Your account history</span>
          </div>

          {groupedOrders.length > 0 ? (
            <div className="customer-rewards-transactions">
              {groupedOrders.map((group) => {
                const order = group.order;

                // Use the earned transaction when an order has both
                // earned and redeemed rewards.
                const earnedTransaction = group.transactions.find(
                  (transaction) => transaction.type === "earned"
                );

                const redeemedTransaction = group.transactions.find(
                  (transaction) => transaction.type === "redeemed"
                );

                const displayedTransaction =
                  earnedTransaction ||
                  redeemedTransaction ||
                  group.transactions[0];

                const amount =
                  displayedTransaction.amountCents != null
                    ? displayedTransaction.amountCents / 100
                    : Number(displayedTransaction.amount || 0);

                const isEarned = !!earnedTransaction;

                const orderDate =
                  order?.createdAt ||
                  displayedTransaction.createdAt;

                const isExpanded = !!expandedOrders[group.id];

                const redeemedAmount = group.transactions
                  .filter(
                    (transaction) => transaction.type === "redeemed"
                  )
                  .reduce((total, transaction) => {
                    const value =
                      transaction.amountCents != null
                        ? transaction.amountCents / 100
                        : Number(transaction.amount || 0);

                    return total + Math.abs(value);
                  }, 0);

                return (
                  <div
                    className="customer-rewards-transaction"
                    key={group.id}
                  >
                    {/* MAIN ORDER ROW */}
                    <div className="customer-rewards-transaction-main">

                      {/* LEFT: ORDER, DATE, TOTAL */}
                      <div className="customer-rewards-order-info">
                        <h3>Order</h3>

                        <span>
                          {orderDate
                            ? new Date(orderDate).toLocaleDateString(
                                "en-US",
                                {
                                  month: "long",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )
                            : ""}
                        </span>

                        {order?.total != null && (
                          <strong>
                            Order total: {formatMoney(order.total)}
                          </strong>
                        )}

                        {order && (
                          <button
                            type="button"
                            className="customer-rewards-details-toggle"
                            onClick={() =>
                              toggleOrderDetails(group.id)
                            }
                          >
                            {isExpanded
                              ? "Hide order details ↑"
                              : "View order details ↓"}
                          </button>
                        )}
                      </div>

                      {/* RIGHT: REWARD AMOUNT */}
                      <div className="customer-rewards-earned">
                        <strong>
                          {isEarned ? "+" : ""}
                          {formatMoney(amount)}
                        </strong>

                        <span>
                          {isEarned
                            ? "Earned"
                            : displayedTransaction.type === "redeemed"
                            ? "Redeemed"
                            : displayedTransaction.type ===
                              "refund_reversal"
                            ? "Refund reversal"
                            : "Account adjustment"}
                        </span>
                      </div>
                    </div>

                    {/* EXPANDED ORDER DETAILS */}
                  
{isExpanded && order && (
  <div className="customer-rewards-order-details">
    <h4>Order details</h4>

    <p className="customer-rewards-order-number">
      <strong>Order:</strong> #{order.orderNumber}
    </p>

    {order.customerPhone && (
      <p><strong>Phone:</strong> {order.customerPhone}</p>
    )}

    <p><strong>Items:</strong></p>

    <div className="customer-rewards-order-items">
      {order.items?.map((item, idx) => {
        const getItemDescription = (item) => {
          if (item.filling) {
            let description = `${item.filling} tamale`;

            if (item.wrapper) description += ` - ${item.wrapper}`;
            if (item.sauce && item.sauce !== "None") {
              description += ` - ${item.sauce} sauce`;
            }
            if (item.vegOil) description += " - Veggie Oil";
            if (item.fruit) description += " - with Fruit";

            return description;
          }

          if (item.name) return item.name;
          return "Custom item";
        };

        const labelStart = `${item.quantity}${
          item.size
            ? " " + item.size
            : item.unit
            ? " " + item.unit
            : ""
        }`;

        const price = parseFloat(item.price) || 0;

        return (
          <div className="customer-rewards-order-item" key={item._id || idx}>
            <div>
              <strong>
                {labelStart} {getItemDescription(item)}
              </strong>
            </div>
            <strong>
              {formatMoney(price * Number(item.quantity || 0))}
            </strong>
          </div>
        );
      })}
    </div>

    <div className="customer-rewards-order-totals">
      <div>
        <span>PromoCode:</span>
        <span>{order.coupon || "-"}</span>
      </div>

      <div>
        <span>Discount:</span>
        <span>
          {order.discount > 0
            ? `-${formatMoney(order.discount)}`
            : "-"}
        </span>
      </div>

      <div>
        <span>Subtotal:</span>
        <span>{formatMoney(order.subtotal)}</span>
      </div>

      <div>
        <span>Tax:</span>
        <span>{formatMoney(order.tax)}</span>
      </div>

<div>
  <span>Delivery Fee:</span>
  <span>
    {formatMoney(order.deliveryAddress?.fee)}
  </span>
</div>
   
      {order.fulfillmentMethod === "pickup" && (
        <div>
          <span>Fulfillment:</span>
          <span>Free pickup</span>
        </div>
      )}

      <div>
        <span>Tip:</span>
        <span>{formatMoney(order.tip)}</span>
      </div>

      {(order.rewardsRedeemedCents > 0 ||
        order.rewardsRedeemed > 0) && (
        <div className="customer-rewards-redeemed">
          <span>Rewards redeemed:</span>
          <span>
            -{formatMoney(
              order.rewardsRedeemedCents > 0
                ? order.rewardsRedeemedCents / 100
                : order.rewardsRedeemed
            )}
          </span>
        </div>
      )}

      <div className="customer-rewards-order-final-total">
        <strong>Order total:</strong>
        <strong>{formatMoney(order.total)}</strong>
      </div>
    </div>

    <div className="customer-rewards-order-delivery">
      <p>
        <strong>Delivery Date & Time:</strong>{" "}
        {order.deliveryDate} at {order.deliveryTime}
      </p>

      {order.fulfillmentMethod === "delivery" && (
        <>
          <p>
            <strong>Delivery Address:</strong>{" "}
            {order.deliveryAddress?.fullAddress ||
              [
                order.deliveryAddress?.street,
                order.deliveryAddress?.apt,
                order.deliveryAddress?.city,
                order.deliveryAddress?.state,
                order.deliveryAddress?.zip,
              ].filter(Boolean).join(", ") || "-"}
          </p>

          {order.deliveryAddress?.instructions && (
            <p>
              <strong>Instructions:</strong>{" "}
              {order.deliveryAddress.instructions}
            </p>
          )}
        </>
      )}

      {order.message && (
        <p>
          <strong>Message:</strong> {order.message}
        </p>
      )}

      {order.createdAt && (
        <p>
          <strong>Ordered:</strong>{" "}
          {new Date(order.createdAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      )}
    </div>
  </div>
)}

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="customer-rewards-empty">
              <div className="customer-rewards-empty-icon">
                🎁
              </div>

              <h3>No activity to display</h3>

              <p>
                Your earned and redeemed rewards will appear here.
              </p>
            </div>
          )}
        </section>

        {/* FOOTER */}
        <div className="customer-rewards-footer">
          <Link to="/OnlineOrdering">START AN ORDER</Link>

          <Link to="/">BACK TO HOME</Link>

          <button
            className="customer-rewards-logout"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? "SIGNING OUT..." : "LOG OUT"}
          </button>
        </div>
      </main>
    </div>
  );
};

export default CustomerRewardsPage;
