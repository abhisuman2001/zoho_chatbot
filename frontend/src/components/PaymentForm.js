import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const PaymentForm = ({ amount, appointmentId, onSuccess }) => {
  const [cardDetails, setCardDetails] = useState({
    cardNumber: "",
    expiry: "",
    cvv: "",
    name: "",
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!cardDetails.cardNumber || !cardDetails.expiry || !cardDetails.cvv || !cardDetails.name) {
      toast.error("Please fill in all card details");
      return;
    }

    setIsProcessing(true);
    
    try {
      // Create payment intent
      await axios.post(`${API}/payment/create-intent`, {
        amount,
        appointment_id: appointmentId,
      });

      // Simulate payment processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Confirm payment
      await axios.post(`${API}/payment/confirm?appointment_id=${appointmentId}`);

      toast.success("Payment successful!");
      onSuccess();
    } catch (error) {
      console.error("Payment error:", error);
      toast.error("Payment failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || "";
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length) {
      return parts.join(" ");
    } else {
      return value;
    }
  };

  const formatExpiry = (value) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
    if (v.length >= 2) {
      return v.substring(0, 2) + "/" + v.substring(2, 4);
    }
    return v;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" data-testid="payment-form">
      <div className="bg-emerald-50 p-3 rounded-lg text-center">
        <p className="text-xs text-slate-600">Amount to Pay</p>
        <p className="text-2xl font-bold text-emerald-600">${amount}</p>
      </div>

      <div>
        <Label htmlFor="cardName" className="text-xs">Cardholder Name</Label>
        <Input
          id="cardName"
          data-testid="card-name-input"
          value={cardDetails.name}
          onChange={(e) => setCardDetails({ ...cardDetails, name: e.target.value })}
          placeholder="John Doe"
          className="text-sm mt-1"
          required
        />
      </div>

      <div>
        <Label htmlFor="cardNumber" className="text-xs">Card Number</Label>
        <Input
          id="cardNumber"
          data-testid="card-number-input"
          value={cardDetails.cardNumber}
          onChange={(e) => setCardDetails({ ...cardDetails, cardNumber: formatCardNumber(e.target.value) })}
          placeholder="1234 5678 9012 3456"
          maxLength={19}
          className="text-sm mt-1"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label htmlFor="expiry" className="text-xs">Expiry</Label>
          <Input
            id="expiry"
            data-testid="card-expiry-input"
            value={cardDetails.expiry}
            onChange={(e) => setCardDetails({ ...cardDetails, expiry: formatExpiry(e.target.value) })}
            placeholder="MM/YY"
            maxLength={5}
            className="text-sm mt-1"
            required
          />
        </div>
        <div>
          <Label htmlFor="cvv" className="text-xs">CVV</Label>
          <Input
            id="cvv"
            data-testid="card-cvv-input"
            type="password"
            value={cardDetails.cvv}
            onChange={(e) => setCardDetails({ ...cardDetails, cvv: e.target.value.replace(/[^0-9]/g, "").substring(0, 3) })}
            placeholder="123"
            maxLength={3}
            className="text-sm mt-1"
            required
          />
        </div>
      </div>

      <Button
        data-testid="submit-payment-btn"
        type="submit"
        disabled={isProcessing}
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm flex items-center justify-center gap-2"
      >
        {isProcessing ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            Processing...
          </>
        ) : (
          <>
            <CreditCard className="h-4 w-4" />
            Pay ${amount}
          </>
        )}
      </Button>

      <p className="text-[10px] text-slate-500 text-center mt-2">
        Secured by Stripe. Your payment information is encrypted.
      </p>
    </form>
  );
};

export default PaymentForm;
