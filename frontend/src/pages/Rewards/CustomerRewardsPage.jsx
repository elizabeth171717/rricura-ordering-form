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

  const formatMoney = (amount) =>
    Number(amount || 0).toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });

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
          setError("Unable to load your rewards account. Please try again.");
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

        <section className="customer-rewards-balance">
          <p>AVAILABLE REWARDS</p>
          <h2>{formatMoney(account.rewardsBalance)}</h2>
          <span>Ready to use on your next qualifying order</span>
        </section>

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

        <section className="customer-rewards-activity">
          <div className="customer-rewards-activity-heading">
            <h2>Rewards Activity</h2>
            <span>Your account history</span>
          </div>

          {account.transactions?.length > 0 ? (
            <div className="customer-rewards-transactions">
              {account.transactions.map((transaction, index) => {
                const labels = {
                  earned: "Reward earned",
                  redeemed: "Reward redeemed",
                  refund_reversal: "Refund reversal",
                  adjustment: "Account adjustment",
                };

                const hasAmount =
                  transaction.amountCents != null ||
                  transaction.amount != null;

                const amount =
                  transaction.amountCents != null
                    ? transaction.amountCents / 100
                    : transaction.amount;

                return (
                  <div
                    className="customer-rewards-transaction"
                    key={transaction._id || index}
                  >
                    <div>
                     <h3>
  {transaction.description ||
    labels[transaction.type] ||
    transaction.type ||
    "Rewards transaction"}
</h3>

<span>
  Order #{transaction.orderNumber}
</span>

                      <span>
                        {transaction.createdAt
                          ? new Date(
                              transaction.createdAt
                            ).toLocaleDateString()
                          : ""}
                      </span>
                    </div>

                    {hasAmount && (
                      <strong>{formatMoney(amount)}</strong>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="customer-rewards-empty">
              <div className="customer-rewards-empty-icon">🎁</div>
              <h3>No activity to display</h3>
              <p>
                Your earned and redeemed rewards will appear here.
              </p>
            </div>
          )}
        </section>

        <div className="customer-rewards-footer">
          <Link to="/OnlineOrdering">START AN ORDER</Link>
          <Link to="/">BACK TO HOME</Link>
        </div>
      </main>
    </div>
  );
};

export default CustomerRewardsPage;