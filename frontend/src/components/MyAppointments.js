import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Calendar, Clock, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MyAppointments = ({ email }) => {
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchAppointments();
  }, [email]);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API}/appointments?email=${email}`);
      // Filter upcoming appointments
      const upcoming = response.data.filter(apt => apt.status === "scheduled");
      setAppointments(upcoming);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast.error("Failed to fetch appointments");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = async (appointmentId) => {
    try {
      await axios.delete(`${API}/appointments/${appointmentId}`);
      toast.success("Appointment cancelled successfully");
      fetchAppointments();
    } catch (error) {
      console.error("Error cancelling appointment:", error);
      toast.error("Failed to cancel appointment");
    }
  };

  if (isLoading) {
    return <div className="text-xs text-slate-600">Loading appointments...</div>;
  }

  if (appointments.length === 0) {
    return (
      <div className="text-center p-4" data-testid="no-appointments">
        <AlertCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <p className="text-xs text-slate-600">No upcoming appointments found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2" data-testid="appointments-list">
      {appointments.map((apt) => (
        <Card key={apt.id} className="p-3 border-slate-200" data-testid={`appointment-${apt.id}`}>
          <div className="space-y-2">
            <h4 className="font-bold text-sm text-slate-900">{apt.service_name}</h4>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Calendar className="h-3 w-3" />
              <span>{new Date(apt.date).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Clock className="h-3 w-3" />
              <span>{apt.time_slot}</span>
            </div>
            <div className="flex gap-2 mt-2">
              <Button
                data-testid={`cancel-appointment-${apt.id}`}
                onClick={() => handleCancel(apt.id)}
                variant="destructive"
                size="sm"
                className="text-xs flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};

export default MyAppointments;
