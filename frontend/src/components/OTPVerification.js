import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const OTPVerification = ({ phone, onVerified }) => {
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendOTP = async () => {
    setIsLoading(true);
    try {
      await axios.post(`${API}/otp/send`, { phone });
      setOtpSent(true);
      toast.success("OTP sent to your phone! (Demo: use 123456)");
    } catch (error) {
      console.error("OTP send error:", error);
      toast.error("Failed to send OTP");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      toast.error("Please enter 6-digit OTP");
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${API}/otp/verify`, { phone, code: otp });
      toast.success("Phone verified successfully!");
      onVerified();
    } catch (error) {
      console.error("OTP verification error:", error);
      toast.error("Invalid OTP. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-3" data-testid="otp-verification">
      {!otpSent ? (
        <Button
          data-testid="send-otp-btn"
          onClick={handleSendOTP}
          disabled={isLoading}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
        >
          {isLoading ? "Sending..." : "Send OTP"}
        </Button>
      ) : (
        <>
          <div className="text-xs text-slate-600 mb-2">
            Enter the 6-digit code sent to {phone}
          </div>
          <div className="flex justify-center">
            <InputOTP
              data-testid="otp-input"
              maxLength={6}
              value={otp}
              onChange={(value) => setOtp(value)}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>
          <Button
            data-testid="verify-otp-btn"
            onClick={handleVerifyOTP}
            disabled={isLoading || otp.length !== 6}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm mt-2"
          >
            {isLoading ? "Verifying..." : "Verify OTP"}
          </Button>
          <Button
            data-testid="resend-otp-btn"
            onClick={handleSendOTP}
            variant="ghost"
            disabled={isLoading}
            className="w-full text-xs"
          >
            Resend OTP
          </Button>
        </>
      )}
    </div>
  );
};

export default OTPVerification;
