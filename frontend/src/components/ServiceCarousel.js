import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, DollarSign, ChevronLeft, ChevronRight } from "lucide-react";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ServiceCarousel = ({ onServiceSelect }) => {
  const [services, setServices] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const response = await axios.get(`${API}/services`);
      setServices(response.data);
    } catch (error) {
      console.error("Error fetching services:", error);
    }
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % services.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + services.length) % services.length);
  };

  if (services.length === 0) {
    return <div className="text-sm text-slate-600">Loading services...</div>;
  }

  const currentService = services[currentIndex];

  return (
    <div className="w-full" data-testid="service-carousel">
      <Card className="overflow-hidden border-slate-200">
        <div className="relative">
          <img
            src={currentService.image_url}
            alt={currentService.name}
            className="w-full h-40 object-cover"
            onError={(e) => {
              e.target.src = `https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=300&fit=crop`;
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          <div className="absolute bottom-2 left-2 right-2">
            <h4 className="text-white font-bold text-sm">{currentService.name}</h4>
          </div>
        </div>
        
        <div className="p-3 space-y-2">
          <p className="text-xs text-slate-600 line-clamp-2">{currentService.description}</p>
          
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1 text-slate-600">
              <Clock className="h-3 w-3" />
              <span>{currentService.duration} min</span>
            </div>
            <div className="flex items-center gap-1 text-emerald-600 font-bold">
              <DollarSign className="h-3 w-3" />
              <span>{currentService.price}</span>
            </div>
          </div>
          
          <Button
            data-testid={`select-service-${currentService.id}`}
            onClick={() => onServiceSelect(currentService)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2"
          >
            Select This Service
          </Button>
        </div>
      </Card>
      
      {services.length > 1 && (
        <div className="flex items-center justify-center gap-2 mt-2">
          <Button
            data-testid="carousel-prev-btn"
            onClick={prevSlide}
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs text-slate-600">
            {currentIndex + 1} / {services.length}
          </span>
          <Button
            data-testid="carousel-next-btn"
            onClick={nextSlide}
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default ServiceCarousel;
