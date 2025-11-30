import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AppointmentForm = ({ service, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    date: null,
    timeSlot: "",
  });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (formData.date && formData.email) {
      fetchAvailableSlots();
    }
  }, [formData.date, formData.email]);

  const fetchAvailableSlots = async () => {
    setLoadingSlots(true);
    try {
      const response = await axios.get(`${API}/calendar/available-slots`, {
        params: {
          email: formData.email,
          date: formData.date.toISOString(),
        },
      });
      setAvailableSlots(response.data.available_slots);
    } catch (error) {
      console.error("Error fetching slots:", error);
      // Fallback slots
      setAvailableSlots([
        "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
        "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"
      ]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.phone || !formData.date || !formData.timeSlot) {
      toast.error("Please fill in all fields");
      return;
    }

    onSubmit({
      ...formData,
      date: formData.date.toISOString(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" data-testid="appointment-form">
      <div>
        <Label htmlFor="name" className="text-xs">Full Name</Label>
        <Input
          id="name"
          data-testid="appointment-name-input"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="John Doe"
          className="text-sm mt-1"
          required
        />
      </div>

      <div>
        <Label htmlFor="email" className="text-xs">Email</Label>
        <Input
          id="email"
          data-testid="appointment-email-input"
          type="email"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="john@example.com"
          className="text-sm mt-1"
          required
        />
      </div>

      <div>
        <Label htmlFor="phone" className="text-xs">Phone Number</Label>
        <Input
          id="phone"
          data-testid="appointment-phone-input"
          type="tel"
          value={formData.phone}
          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          placeholder="+1234567890"
          className="text-sm mt-1"
          required
        />
      </div>

      <div>
        <Label className="text-xs">Preferred Date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              data-testid="appointment-date-picker"
              variant="outline"
              className="w-full justify-start text-left font-normal text-sm mt-1"
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {formData.date ? format(formData.date, "PPP") : "Pick a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={formData.date}
              onSelect={(date) => setFormData({ ...formData, date, timeSlot: "" })}
              disabled={(date) => date < new Date()}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      {formData.date && (
        <div>
          <Label className="text-xs">Time Slot</Label>
          <Select
            value={formData.timeSlot}
            onValueChange={(value) => setFormData({ ...formData, timeSlot: value })}
          >
            <SelectTrigger data-testid="appointment-time-select" className="text-sm mt-1">
              <SelectValue placeholder="Select time" />
            </SelectTrigger>
            <SelectContent>
              {loadingSlots ? (
                <SelectItem value="loading" disabled>Loading slots...</SelectItem>
              ) : availableSlots.length > 0 ? (
                availableSlots.map((slot) => (
                  <SelectItem key={slot} value={slot} data-testid={`time-slot-${slot}`}>
                    {slot}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="none" disabled>No slots available</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      )}

      <Button
        data-testid="submit-appointment-btn"
        type="submit"
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
      >
        Continue to Verification
      </Button>
    </form>
  );
};

export default AppointmentForm;
