import React from "react";
import { Calendar, Clock, Shield, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const HomePage = () => {
  const scrollToBot = () => {
    const chatButton = document.querySelector('[data-testid="chat-widget-button"]');
    if (chatButton) {
      chatButton.click();
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-block">
                <span className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                  AI-Powered Healthcare Assistant
                </span>
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Smart Medical Appointments at Your Fingertips
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                Experience seamless healthcare scheduling with our intelligent chatbot. Book, reschedule, and manage your medical appointments effortlessly.
              </p>
              <div className="flex flex-wrap gap-4">
                <Button 
                  data-testid="get-started-btn"
                  onClick={scrollToBot} 
                  size="lg" 
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-6 text-lg rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                >
                  Get Started <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  data-testid="learn-more-btn"
                  variant="outline" 
                  size="lg" 
                  className="border-2 border-emerald-600 text-emerald-600 hover:bg-emerald-50 px-8 py-6 text-lg rounded-xl transition-all duration-300"
                >
                  Learn More
                </Button>
              </div>
            </div>
            <div className="relative">
              <div className="relative z-10 bg-white rounded-3xl shadow-2xl p-8 border border-emerald-100">
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-4 bg-emerald-50 rounded-xl">
                    <Calendar className="h-8 w-8 text-emerald-600" />
                    <div>
                      <p className="font-semibold text-slate-900">Book Appointment</p>
                      <p className="text-sm text-slate-600">Schedule in seconds</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-cyan-50 rounded-xl">
                    <Clock className="h-8 w-8 text-cyan-600" />
                    <div>
                      <p className="font-semibold text-slate-900">Real-time Slots</p>
                      <p className="text-sm text-slate-600">See availability instantly</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 bg-teal-50 rounded-xl">
                    <Shield className="h-8 w-8 text-teal-600" />
                    <div>
                      <p className="font-semibold text-slate-900">Secure & Private</p>
                      <p className="text-sm text-slate-600">Your data is protected</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -top-6 -right-6 w-72 h-72 bg-emerald-200 rounded-full blur-3xl opacity-30"></div>
              <div className="absolute -bottom-6 -left-6 w-72 h-72 bg-cyan-200 rounded-full blur-3xl opacity-30"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Why Choose Our Smart Assistant?
            </h2>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
              Powered by cutting-edge AI technology to make healthcare scheduling effortless
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="group p-8 rounded-2xl border-2 border-slate-100 hover:border-emerald-200 hover:shadow-xl transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Sparkles className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">AI-Powered Chat</h3>
              <p className="text-slate-600 leading-relaxed">
                Natural conversations with our intelligent assistant that understands your needs and guides you through the booking process.
              </p>
            </div>

            <div className="group p-8 rounded-2xl border-2 border-slate-100 hover:border-cyan-200 hover:shadow-xl transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Calendar className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Google Calendar Sync</h3>
              <p className="text-slate-600 leading-relaxed">
                Seamlessly integrate with your Google Calendar. All appointments automatically sync to keep you organized.
              </p>
            </div>

            <div className="group p-8 rounded-2xl border-2 border-slate-100 hover:border-teal-200 hover:shadow-xl transition-all duration-300">
              <div className="w-14 h-14 bg-gradient-to-br from-teal-500 to-emerald-500 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Shield className="h-7 w-7 text-white" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Secure Payments</h3>
              <p className="text-slate-600 leading-relaxed">
                Integrated Stripe payment system ensures your transactions are safe and secure with industry-leading encryption.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 px-6 bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Our Medical Services
            </h2>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
              Comprehensive healthcare services available for booking
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { name: "General Consultation", icon: "🩺", price: "$50" },
              { name: "Specialist Care", icon: "👨‍⚕️", price: "$100" },
              { name: "Follow-up Visit", icon: "📋", price: "$30" },
              { name: "Dental Care", icon: "🦷", price: "$75" }
            ].map((service, index) => (
              <div key={index} className="bg-white p-6 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-200">
                <div className="text-4xl mb-4">{service.icon}</div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{service.name}</h3>
                <p className="text-2xl font-bold text-emerald-600">{service.price}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Ready to Book Your Appointment?
          </h2>
          <p className="text-lg sm:text-xl mb-8 text-emerald-50">
            Start chatting with our AI assistant now and schedule your visit in minutes
          </p>
          <Button 
            data-testid="cta-start-btn"
            onClick={scrollToBot}
            size="lg" 
            className="bg-white text-emerald-600 hover:bg-emerald-50 px-10 py-7 text-lg rounded-xl shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105 font-semibold"
          >
            Start Booking Now <ArrowRight className="ml-2 h-6 w-6" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12 px-6">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-sm">
            © 2025 Smart Medical Appointments. Powered by AI Technology.
          </p>
          <p className="text-xs mt-2 text-slate-500">
            Built with React, FastAPI, Google Calendar, Stripe & OpenAI
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
