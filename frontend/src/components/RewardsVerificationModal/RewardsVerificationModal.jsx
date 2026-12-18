
import React, { useState } from "react";
import axios from "axios";
import { BACKEND_URL } from "../../constants/constants";

const RewardsVerificationModal = ({ isOpen, onClose, onVerified }) => {
  const [rewardsEmail, setRewardsEmail] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationStep, setVerificationStep] = useState("email");
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [rewardsError, setRewardsError] = useState("");
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);

  const handleClose = () => {
    setRewardsError("");
    setVerificationCode("");
    setVerificationStep("email");
    onClose();
  };

  const handleSendVerificationCode = async () => {
    if (!rewardsEmail.trim()) {
      setRewardsError("Please enter your email address.");
      return;
    }

    try {
      setIsSendingCode(true);
      setRewardsError("");

      const response = await axios.post(
        `${BACKEND_URL}/api/rricura/rewards/request-code`,
        { email: rewardsEmail.trim().toLowerCase() }
      );

      if (response.data.success) {
        setVerificationStep("code");
      } else {
        setRewardsError(
          response.data.message || "Unable to send verification code."
        );
      }
    } catch (error) {
      console.error("Rewards verification error:", error);
      setRewardsError(
        error.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyRewardsEmail = async () => {
    if (!verificationCode.trim() || verificationCode.trim().length !== 6) {
      setRewardsError("Please enter the six-digit verification code.");
      return;
    }

    try {
      setIsVerifyingCode(true);
      setRewardsError("");

      const response = await axios.post(
        `${BACKEND_URL}/api/rricura/rewards/verify-code`,
        {
          email: rewardsEmail.trim().toLowerCase(),
          code: verificationCode.trim(),
        },
        { withCredentials: true }
      );

      if (response.data.success) {
        setVerificationCode("");
        setRewardsError("");
        onClose();

        if (onVerified) {
          onVerified(response.data);
        }
      } else {
        setRewardsError(
          response.data.message || "Verification failed. Please try again."
        );
      }
    } catch (error) {
      console.error("Rewards email verification error:", error);
      setRewardsError(
        error.response?.data?.message ||
          "Unable to verify your email. Please try again."
      );
    } finally {
      setIsVerifyingCode(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="rewards-modal-overlay">
      <div className="rewards-modal">
        <button
          type="button"
          className="rewards-modal-close"
          aria-label="Close rewards window"
          onClick={handleClose}
        >
          ×
        </button>

        <h2>🎁 Rricura Rewards</h2>

        {rewardsError && (
          <p className="rewards-error">{rewardsError}</p>
        )}

        {verificationStep === "verified" ? (
          <>
            <h3>🎉 Email Verified!</h3>
            <p>Your Rricura Rewards account is now verified.</p>
            <button type="button" onClick={handleClose}>
              CLOSE
            </button>
          </>
        ) : verificationStep === "email" ? (
          <>
            <p>
              Enter your email to sign up or sign in to your Rricura Rewards
              account. We'll send you a secure code to confirm it's you.
            </p>

            <input
              type="email"
              placeholder="Your email address"
              value={rewardsEmail}
              onChange={(e) => setRewardsEmail(e.target.value)}
            />

            <button
              type="button"
              onClick={handleSendVerificationCode}
              disabled={isSendingCode}
            >
              {isSendingCode ? "SENDING..." : "SEND SIGN-IN CODE"}
            </button>
          </>
        ) : (
          <>
            <p>
              Verify it's you. Enter the six-digit code we sent to your email.
            </p>

            <input
              type="text"
              inputMode="numeric"
              maxLength="6"
              placeholder="000000"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
            />

            <button
              type="button"
              onClick={handleVerifyRewardsEmail}
              disabled={isVerifyingCode}
            >
              {isVerifyingCode ? "VERIFYING..." : "VERIFY & SIGN IN"}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default RewardsVerificationModal;
