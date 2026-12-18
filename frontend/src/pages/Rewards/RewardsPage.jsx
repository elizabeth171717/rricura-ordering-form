import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { BACKEND_URL } from "../../constants/constants";
import Navigation from "../../components/Navbar/Navigation";
import "./RewardsPage.css";

const RewardsPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkRewardsSession = async () => {
      try {
        const response = await axios.get(
          `${BACKEND_URL}/api/rricura/rewards/me`,
          { withCredentials: true }
        );

        if (response.data.success && response.data.authenticated) {
          navigate("/rewards/dashboard", { replace: true });
        }
      } catch (error) {
        // No valid session: stay on the sign-in page.
      }
    };

    checkRewardsSession();
  }, [navigate]);

  const openRewardsModal = () => {
    navigate("/", {
      state: { openRewardsModal: true },
    });
  };

  return (
    <div className="rewards-page">
      <Navigation />

      <main className="rewards-signin-container">
        <div className="rewards-signin-card">
          <h2>Sign in</h2>

          <p>Sign in or create your rewards account</p>

          <button
            type="button"
            className="rewards-join-button"
            onClick={openRewardsModal}
          >
            JOIN REWARDS
          </button>

          <button
            type="button"
            className="rewards-view-button"
            onClick={openRewardsModal}
          >
            VIEW YOUR REWARDS
          </button>

          <div className="rewards-secure-note">
            <span>🔒</span> Secure email verification
          </div>
        </div>
      </main>
    </div>
  );
};

export default RewardsPage;