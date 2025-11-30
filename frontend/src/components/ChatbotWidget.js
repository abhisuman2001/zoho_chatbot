import React, { useState, useEffect, useRef } from "react";
import { MessageCircle, X, Send, Calendar, Clock, User, Mail, Phone, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import ServiceCarousel from "@/components/ServiceCarousel";
import AppointmentForm from "@/components/AppointmentForm";
import OTPVerification from "@/components/OTPVerification";
import PaymentForm from "@/components/PaymentForm";
import MyAppointments from "@/components/MyAppointments";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`);
  const [currentFlow, setCurrentFlow] = useState(null);
  const [flowData, setFlowData] = useState({});
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      addMessage(
        "Hello! 👋 I'm your medical appointment assistant. How can I help you today?\n\n" +
        "You can:\n" +
        "• Book a new appointment\n" +
        "• View my appointments\n" +
        "• Ask about our services",
        "assistant"
      );
    }
  }, [isOpen]);

  const addMessage = (content, role, component = null) => {
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, content, role, component, timestamp: new Date() },
    ]);
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue("");
    addMessage(userMessage, "user");

    // Check for specific intents
    const lowerMsg = userMessage.toLowerCase();
    
    if (lowerMsg.includes("book") || lowerMsg.includes("appointment") || lowerMsg.includes("schedule")) {
      setIsLoading(true);
      setTimeout(() => {
        addMessage(
          "Great! Let me show you our available services. Please select the one you'd like to book:",
          "assistant",
          "services"
        );
        setIsLoading(false);
      }, 500);
      return;
    }

    if (lowerMsg.includes("view") || lowerMsg.includes("my appointments") || lowerMsg.includes("check")) {
      addMessage(
        "Sure! Let me show you your appointments. Please enter your email:",
        "assistant",
        "email-input"
      );
      return;
    }

    // Send to AI for general queries
    setIsLoading(true);
    try {
      const response = await axios.post(`${API}/chat`, {
        session_id: sessionId,
        message: userMessage,
        context: flowData,
      });

      addMessage(response.data.response, "assistant");
    } catch (error) {
      console.error("Chat error:", error);
      addMessage(
        "I'm here to help! You can book appointments, view your bookings, or ask me about our services.",
        "assistant"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceSelect = (service) => {
    setFlowData({ ...flowData, selectedService: service });
    addMessage(`You selected: ${service.name} ($${service.price})`, "user");
    addMessage(
      "Perfect! Now I need some information to book your appointment:",
      "assistant",
      "appointment-form"
    );
  };

  const handleAppointmentFormSubmit = async (formData) => {
    setFlowData({ ...flowData, ...formData });
    addMessage(
      `Booking details:\n• Name: ${formData.name}\n• Email: ${formData.email}\n• Phone: ${formData.phone}\n• Date: ${new Date(formData.date).toLocaleDateString()}\n• Time: ${formData.timeSlot}`,
      "user"
    );
    
    addMessage(
      "Please verify your phone number with OTP:",
      "assistant",
      "otp-verification"
    );
  };

  const handleOTPVerified = async () => {
    addMessage("Phone verified! ✓", "user");
    
    try {
      const appointmentData = {
        email: flowData.email,
        name: flowData.name,
        phone: flowData.phone,
        service_id: flowData.selectedService.id,
        date: flowData.date,
        time_slot: flowData.timeSlot,
      };

      const response = await axios.post(`${API}/appointments`, appointmentData);
      
      setFlowData({ ...flowData, appointment: response.data });
      
      toast.success("Appointment created successfully!");
      
      addMessage(
        `Your appointment has been scheduled! 🎉\n\nWould you like to proceed with payment ($${flowData.selectedService?.price || '0'})?`,
        "assistant",
        "payment-prompt"
      );
    } catch (error) {
      console.error("Appointment creation error:", error);
      toast.error("Failed to create appointment");
      addMessage(
        "Sorry, there was an error creating your appointment. Please try again.",
        "assistant"
      );
    }
  };

  const handlePaymentSuccess = () => {
    addMessage("Payment completed! 💳", "user");
    addMessage(
      `Your appointment is confirmed! ✅\n\nDetails:\n• Service: ${flowData.selectedService?.name || 'Selected Service'}\n• Date: ${flowData.date ? new Date(flowData.date).toLocaleDateString() : 'Selected Date'}\n• Time: ${flowData.timeSlot || 'Selected Time'}\n\nYou'll receive a confirmation email shortly. Is there anything else I can help you with?`,
      "assistant"
    );
    setFlowData({});
  };

  const handleEmailSubmit = (email) => {
    addMessage(email, "user");
    addMessage(
      "Fetching your appointments...",
      "assistant",
      "my-appointments",
      { email }
    );
  };

  return (
    <>
      {/* Chat Button */}
      <button
        data-testid="chat-widget-button"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full shadow-2xl hover:shadow-3xl flex items-center justify-center transition-all duration-300 hover:scale-110"
        style={{ transform: isOpen ? 'scale(0.9)' : 'scale(1)' }}
      >
        {isOpen ? <X className="h-7 w-7" /> : <MessageCircle className="h-7 w-7" />}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div
          data-testid="chat-widget-window"
          className="fixed bottom-24 right-6 z-50 w-[420px] h-[600px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200"
          style={{ maxHeight: 'calc(100vh - 120px)' }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Medical Assistant</h3>
                <p className="text-xs text-emerald-100">Online • Ready to help</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50" data-testid="chat-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-emerald-600 text-white"
                      : "bg-white text-slate-800 shadow-sm border border-slate-200"
                  }`}
                  data-testid={`chat-message-${msg.role}`}
                >
                  <p className="text-sm whitespace-pre-line leading-relaxed">{msg.content}</p>
                  
                  {msg.component === "services" && (
                    <div className="mt-3">
                      <ServiceCarousel onServiceSelect={handleServiceSelect} />
                    </div>
                  )}
                  
                  {msg.component === "appointment-form" && (
                    <div className="mt-3">
                      <AppointmentForm
                        service={flowData.selectedService}
                        onSubmit={handleAppointmentFormSubmit}
                      />
                    </div>
                  )}
                  
                  {msg.component === "otp-verification" && (
                    <div className="mt-3">
                      <OTPVerification
                        phone={flowData.phone}
                        onVerified={handleOTPVerified}
                      />
                    </div>
                  )}
                  
                  {msg.component === "payment-prompt" && (
                    <div className="mt-3 flex gap-2">
                      <Button
                        data-testid="proceed-payment-btn"
                        onClick={() => {
                          addMessage("Yes, proceed with payment", "user");
                          addMessage(
                            "Please complete the payment:",
                            "assistant",
                            "payment-form"
                          );
                        }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                      >
                        Yes, Pay Now
                      </Button>
                      <Button
                        data-testid="skip-payment-btn"
                        onClick={() => {
                          addMessage("Skip for now", "user");
                          addMessage(
                            "No problem! Your appointment is scheduled. You can pay later at the clinic.",
                            "assistant"
                          );
                          setFlowData({});
                        }}
                        variant="outline"
                        className="text-xs"
                      >
                        Skip
                      </Button>
                    </div>
                  )}
                  
                  {msg.component === "payment-form" && (
                    <div className="mt-3">
                      <PaymentForm
                        amount={flowData.selectedService?.price || 50}
                        appointmentId={flowData.appointment?.id || 'unknown'}
                        onSuccess={handlePaymentSuccess}
                      />
                    </div>
                  )}
                  
                  {msg.component === "email-input" && (
                    <div className="mt-3">
                      <Input
                        data-testid="email-input"
                        type="email"
                        placeholder="Enter your email"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && e.target.value) {
                            handleEmailSubmit(e.target.value);
                          }
                        }}
                        className="text-sm"
                      />
                    </div>
                  )}
                  
                  {msg.component === "my-appointments" && (
                    <div className="mt-3">
                      <MyAppointments email={flowData.email || "test@example.com"} />
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white rounded-2xl px-4 py-3 shadow-sm border border-slate-200">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-emerald-600 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-emerald-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-emerald-600 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-white border-t border-slate-200">
            <div className="flex gap-2">
              <Input
                data-testid="chat-input"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                placeholder="Type your message..."
                className="flex-1 rounded-xl border-slate-300 focus:border-emerald-500 focus:ring-emerald-500"
              />
              <Button
                data-testid="send-message-btn"
                onClick={handleSendMessage}
                disabled={isLoading || !inputValue.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-4"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatbotWidget;
