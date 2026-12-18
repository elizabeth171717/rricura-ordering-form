
import React from "react";
import "./RewardsBanner.css";

const RewardsBanner = ({ onVerifyClick }) => {
  return (
    <div className="rewards-banner">
          <div className="rewards-banner-content">
         <p>🎁 Earn rewards with every order!</p>
  <span>Join Rricura Rewards and earn money toward your next order.</span>

        <button
          type="button"
          className="rewards-banner-btn"
          onClick={onVerifyClick}
        >
          JOIN NOW
        </button>

        <small>
          Already have an account? Use the email from your orders.
        </small>
      </div>
    </div>
  );
};

export default RewardsBanner;
