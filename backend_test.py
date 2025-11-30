import requests
import sys
import json
from datetime import datetime, timedelta

class MedicalBotAPITester:
    def __init__(self, base_url="https://zoho-bot-builder.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                details += f", Response: {response.text[:200]}"
                
            self.log_test(name, success, details)
            return success, response.json() if success else {}

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_services_endpoint(self):
        """Test services endpoint"""
        success, response = self.run_test(
            "Get Services",
            "GET", 
            "services",
            200
        )
        
        if success and isinstance(response, list) and len(response) == 4:
            self.log_test("Services Count Validation", True, "4 services returned")
            # Validate service structure
            service = response[0]
            required_fields = ['id', 'name', 'description', 'duration', 'price', 'image_url']
            has_all_fields = all(field in service for field in required_fields)
            self.log_test("Service Structure Validation", has_all_fields, 
                         f"Required fields: {required_fields}")
        elif success:
            self.log_test("Services Count Validation", False, f"Expected 4 services, got {len(response) if isinstance(response, list) else 'invalid'}")
        
        return success, response

    def test_chat_endpoint(self):
        """Test chat endpoint with AI"""
        chat_data = {
            "session_id": f"test-session-{datetime.now().timestamp()}",
            "message": "Hello, I want to book an appointment",
            "context": {}
        }
        
        success, response = self.run_test(
            "Chat AI Endpoint",
            "POST",
            "chat",
            200,
            data=chat_data
        )
        
        if success and 'response' in response:
            self.log_test("Chat Response Validation", True, "AI response received")
        elif success:
            self.log_test("Chat Response Validation", False, "No 'response' field in chat response")
            
        return success

    def test_otp_flow(self):
        """Test OTP send and verify flow"""
        phone = "+1234567890"
        
        # Test OTP send
        success_send, _ = self.run_test(
            "OTP Send",
            "POST",
            "otp/send",
            200,
            data={"phone": phone}
        )
        
        # Test OTP verify with demo code
        success_verify, _ = self.run_test(
            "OTP Verify (Demo)",
            "POST",
            "otp/verify", 
            200,
            data={"phone": phone, "code": "123456"}
        )
        
        # Test invalid OTP
        success_invalid, _ = self.run_test(
            "OTP Verify (Invalid)",
            "POST",
            "otp/verify",
            400,
            data={"phone": phone, "code": "000000"}
        )
        
        return success_send and success_verify and success_invalid

    def test_appointment_flow(self):
        """Test complete appointment creation flow"""
        # First get services to use a valid service_id
        services_success, services = self.test_services_endpoint()
        if not services_success or not services:
            self.log_test("Appointment Flow - Prerequisites", False, "Could not get services")
            return False
            
        service_id = services[0]['id']
        
        # Test appointment creation
        appointment_data = {
            "email": "test@example.com",
            "name": "Test User",
            "phone": "+1234567890",
            "service_id": service_id,
            "date": (datetime.now() + timedelta(days=1)).isoformat(),
            "time_slot": "10:00 AM"
        }
        
        success_create, appointment = self.run_test(
            "Create Appointment",
            "POST",
            "appointments",
            200,
            data=appointment_data
        )
        
        if not success_create:
            return False
            
        appointment_id = appointment.get('id')
        if not appointment_id:
            self.log_test("Appointment ID Validation", False, "No appointment ID returned")
            return False
            
        # Test get appointments
        success_get, appointments = self.run_test(
            "Get Appointments",
            "GET",
            "appointments",
            200,
            params={"email": "test@example.com"}
        )
        
        # Test cancel appointment
        success_cancel, _ = self.run_test(
            "Cancel Appointment",
            "DELETE",
            f"appointments/{appointment_id}",
            200
        )
        
        return success_create and success_get and success_cancel

    def test_payment_flow(self):
        """Test payment intent creation"""
        # Create a dummy appointment first
        services_success, services = self.test_services_endpoint()
        if not services_success:
            return False
            
        appointment_data = {
            "email": "payment-test@example.com",
            "name": "Payment Test",
            "phone": "+1234567890", 
            "service_id": services[0]['id'],
            "date": (datetime.now() + timedelta(days=1)).isoformat(),
            "time_slot": "11:00 AM"
        }
        
        success_apt, appointment = self.run_test(
            "Create Appointment for Payment",
            "POST",
            "appointments",
            200,
            data=appointment_data
        )
        
        if not success_apt:
            return False
            
        # Test payment intent creation
        payment_data = {
            "amount": 50.00,
            "appointment_id": appointment['id']
        }
        
        success_payment, payment_response = self.run_test(
            "Create Payment Intent",
            "POST",
            "payment/create-intent",
            200,
            data=payment_data
        )
        
        if success_payment and 'client_secret' in payment_response:
            self.log_test("Payment Intent Validation", True, "Client secret received")
        elif success_payment:
            self.log_test("Payment Intent Validation", False, "No client_secret in response")
            
        return success_payment

    def test_calendar_slots(self):
        """Test calendar available slots endpoint"""
        success, response = self.run_test(
            "Get Available Slots",
            "GET",
            "calendar/available-slots",
            200,
            params={
                "email": "test@example.com",
                "date": (datetime.now() + timedelta(days=1)).isoformat()
            }
        )
        
        if success and 'available_slots' in response:
            slots = response['available_slots']
            self.log_test("Available Slots Validation", True, f"Got {len(slots)} slots")
        elif success:
            self.log_test("Available Slots Validation", False, "No available_slots in response")
            
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Medical Bot API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test all endpoints
        self.test_root_endpoint()
        self.test_services_endpoint()
        self.test_chat_endpoint()
        self.test_otp_flow()
        self.test_appointment_flow()
        self.test_payment_flow()
        self.test_calendar_slots()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return 1

def main():
    tester = MedicalBotAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())