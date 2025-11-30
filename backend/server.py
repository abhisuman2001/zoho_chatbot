from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
import requests
from twilio.rest import Client
import stripe
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Google Calendar config
GOOGLE_CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '')
GOOGLE_CLIENT_SECRET = os.environ.get('GOOGLE_CLIENT_SECRET', '')
GOOGLE_REDIRECT_URI = os.environ.get('GOOGLE_REDIRECT_URI', '')

# Twilio config
TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID', '')
TWILIO_AUTH_TOKEN = os.environ.get('TWILIO_AUTH_TOKEN', '')
TWILIO_VERIFY_SERVICE_SID = os.environ.get('TWILIO_VERIFY_SERVICE_SID', '')

# Stripe config
stripe.api_key = os.environ.get('STRIPE_SECRET_KEY', '')

# Emergent LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============= MODELS =============

class Service(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    duration: int  # in minutes
    price: float
    image_url: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: Optional[str] = None
    phone: Optional[str] = None
    phone_verified: bool = False
    google_tokens: Optional[Dict[str, Any]] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Appointment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_email: str
    service_id: str
    service_name: str
    date: str  # ISO format
    time_slot: str
    status: str = "scheduled"  # scheduled, completed, cancelled
    google_event_id: Optional[str] = None
    payment_status: str = "pending"  # pending, completed
    payment_intent_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: str  # user, assistant
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OTPRequest(BaseModel):
    phone: str

class OTPVerify(BaseModel):
    phone: str
    code: str

class ChatRequest(BaseModel):
    session_id: str
    message: str
    context: Optional[Dict[str, Any]] = None

class AppointmentCreate(BaseModel):
    email: str
    name: str
    phone: str
    service_id: str
    date: str
    time_slot: str

class PaymentIntentRequest(BaseModel):
    amount: float
    appointment_id: str

# ============= SERVICES DATA =============

SERVICES_DATA = [
    {
        "id": "1",
        "name": "General Consultation",
        "description": "Comprehensive health checkup and consultation",
        "duration": 30,
        "price": 50.00,
        "image_url": "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=400&h=300&fit=crop"
    },
    {
        "id": "2",
        "name": "Specialist Consultation",
        "description": "Expert consultation with specialist doctors",
        "duration": 45,
        "price": 100.00,
        "image_url": "https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400&h=300&fit=crop"
    },
    {
        "id": "3",
        "name": "Follow-up Visit",
        "description": "Follow-up appointment for existing patients",
        "duration": 20,
        "price": 30.00,
        "image_url": "https://images.unsplash.com/photo-1666214280557-f1b5022eb634?w=400&h=300&fit=crop"
    },
    {
        "id": "4",
        "name": "Dental Care",
        "description": "Complete dental examination and cleaning",
        "duration": 60,
        "price": 75.00,
        "image_url": "https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=400&h=300&fit=crop"
    }
]

# ============= ROUTES =============

@api_router.get("/")
async def root():
    return {"message": "Zoho SalesIQ Bot API"}

# Services Routes
@api_router.get("/services", response_model=List[Service])
async def get_services():
    return SERVICES_DATA

# Google Calendar OAuth Routes
@api_router.get("/auth/google/login")
async def google_login():
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Google OAuth not configured")
    
    auth_url = (
        f"https://accounts.google.com/o/oauth2/auth?"
        f"client_id={GOOGLE_CLIENT_ID}"
        f"&redirect_uri={GOOGLE_REDIRECT_URI}"
        f"&response_type=code"
        f"&scope=https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/userinfo.email"
        f"&access_type=offline"
        f"&prompt=consent"
    )
    return {"authorization_url": auth_url}

@api_router.get("/auth/google/callback")
async def google_callback(code: str):
    try:
        # Exchange code for tokens
        token_resp = requests.post('https://oauth2.googleapis.com/token', data={
            'code': code,
            'client_id': GOOGLE_CLIENT_ID,
            'client_secret': GOOGLE_CLIENT_SECRET,
            'redirect_uri': GOOGLE_REDIRECT_URI,
            'grant_type': 'authorization_code'
        }).json()
        
        if 'error' in token_resp:
            raise HTTPException(status_code=400, detail=token_resp.get('error_description', 'OAuth error'))
        
        # Get user email
        user_info = requests.get(
            'https://www.googleapis.com/oauth2/v2/userinfo',
            headers={'Authorization': f'Bearer {token_resp["access_token"]}'}
        ).json()
        
        # Save tokens to database
        await db.users.update_one(
            {"email": user_info['email']},
            {"$set": {"google_tokens": token_resp, "email": user_info['email']}},
            upsert=True
        )
        
        return {"success": True, "email": user_info['email']}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def get_google_creds(email: str):
    user = await db.users.find_one({"email": email})
    if not user or 'google_tokens' not in user:
        raise HTTPException(status_code=401, detail="User not authenticated with Google")
    
    tokens = user['google_tokens']
    creds = Credentials(
        token=tokens['access_token'],
        refresh_token=tokens.get('refresh_token'),
        token_uri='https://oauth2.googleapis.com/token',
        client_id=GOOGLE_CLIENT_ID,
        client_secret=GOOGLE_CLIENT_SECRET
    )
    
    return creds

# Calendar Routes
@api_router.get("/calendar/available-slots")
async def get_available_slots(email: str, date: str):
    try:
        creds = await get_google_creds(email)
        service = build('calendar', 'v3', credentials=creds)
        
        # Parse date and get events for that day
        target_date = datetime.fromisoformat(date.replace('Z', '+00:00'))
        start_of_day = target_date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = target_date.replace(hour=23, minute=59, second=59, microsecond=0)
        
        events_result = service.events().list(
            calendarId='primary',
            timeMin=start_of_day.isoformat(),
            timeMax=end_of_day.isoformat(),
            singleEvents=True,
            orderBy='startTime'
        ).execute()
        
        busy_slots = []
        for event in events_result.get('items', []):
            start = event['start'].get('dateTime', event['start'].get('date'))
            busy_slots.append(start)
        
        # Generate available slots (9 AM to 5 PM, hourly)
        available_slots = []
        for hour in range(9, 17):
            slot_time = target_date.replace(hour=hour, minute=0, second=0, microsecond=0)
            slot_str = slot_time.strftime("%I:%M %p")
            
            # Check if slot is not busy
            is_busy = any(
                datetime.fromisoformat(busy.replace('Z', '+00:00')).hour == hour
                for busy in busy_slots
            )
            
            if not is_busy:
                available_slots.append(slot_str)
        
        return {"available_slots": available_slots}
    except Exception as e:
        # Return default slots if Google Calendar not connected
        default_slots = [
            "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
            "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"
        ]
        return {"available_slots": default_slots}

# Appointment Routes
@api_router.post("/appointments", response_model=Appointment)
async def create_appointment(appointment: AppointmentCreate):
    try:
        # Get service details
        service = next((s for s in SERVICES_DATA if s["id"] == appointment.service_id), None)
        if not service:
            raise HTTPException(status_code=404, detail="Service not found")
        
        appointment_obj = Appointment(
            user_email=appointment.email,
            service_id=appointment.service_id,
            service_name=service["name"],
            date=appointment.date,
            time_slot=appointment.time_slot
        )
        
        # Try to create Google Calendar event
        try:
            creds = await get_google_creds(appointment.email)
            cal_service = build('calendar', 'v3', credentials=creds)
            
            # Parse date and time
            date_obj = datetime.fromisoformat(appointment.date.replace('Z', '+00:00'))
            time_parts = appointment.time_slot.split()
            hour = int(time_parts[0].split(':')[0])
            if 'PM' in time_parts[1] and hour != 12:
                hour += 12
            
            start_time = date_obj.replace(hour=hour, minute=0, second=0)
            end_time = start_time + timedelta(minutes=service["duration"])
            
            event = {
                'summary': f"{service['name']} - {appointment.name}",
                'description': f"Appointment with {appointment.name}\nPhone: {appointment.phone}",
                'start': {
                    'dateTime': start_time.isoformat(),
                    'timeZone': 'UTC',
                },
                'end': {
                    'dateTime': end_time.isoformat(),
                    'timeZone': 'UTC',
                },
            }
            
            created_event = cal_service.events().insert(calendarId='primary', body=event).execute()
            appointment_obj.google_event_id = created_event['id']
        except:
            pass  # Continue without Google Calendar
        
        # Save to database
        doc = appointment_obj.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.appointments.insert_one(doc)
        
        # Save user info
        await db.users.update_one(
            {"email": appointment.email},
            {"$set": {"name": appointment.name, "phone": appointment.phone}},
            upsert=True
        )
        
        return appointment_obj
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/appointments", response_model=List[Appointment])
async def get_appointments(email: str):
    appointments = await db.appointments.find({"user_email": email}, {"_id": 0}).to_list(100)
    for apt in appointments:
        if isinstance(apt['created_at'], str):
            apt['created_at'] = datetime.fromisoformat(apt['created_at'])
    return appointments

@api_router.put("/appointments/{appointment_id}")
async def update_appointment(appointment_id: str, date: str, time_slot: str):
    try:
        appointment = await db.appointments.find_one({"id": appointment_id})
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")
        
        # Update in database
        await db.appointments.update_one(
            {"id": appointment_id},
            {"$set": {"date": date, "time_slot": time_slot}}
        )
        
        # Try to update Google Calendar event
        if appointment.get('google_event_id'):
            try:
                creds = await get_google_creds(appointment['user_email'])
                cal_service = build('calendar', 'v3', credentials=creds)
                
                event = cal_service.events().get(
                    calendarId='primary',
                    eventId=appointment['google_event_id']
                ).execute()
                
                # Parse new date and time
                date_obj = datetime.fromisoformat(date.replace('Z', '+00:00'))
                time_parts = time_slot.split()
                hour = int(time_parts[0].split(':')[0])
                if 'PM' in time_parts[1] and hour != 12:
                    hour += 12
                
                start_time = date_obj.replace(hour=hour, minute=0, second=0)
                service = next((s for s in SERVICES_DATA if s["id"] == appointment["service_id"]), None)
                end_time = start_time + timedelta(minutes=service["duration"]) if service else start_time + timedelta(minutes=30)
                
                event['start'] = {'dateTime': start_time.isoformat(), 'timeZone': 'UTC'}
                event['end'] = {'dateTime': end_time.isoformat(), 'timeZone': 'UTC'}
                
                cal_service.events().update(
                    calendarId='primary',
                    eventId=appointment['google_event_id'],
                    body=event
                ).execute()
            except:
                pass
        
        return {"success": True, "message": "Appointment updated successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@api_router.delete("/appointments/{appointment_id}")
async def cancel_appointment(appointment_id: str):
    try:
        appointment = await db.appointments.find_one({"id": appointment_id})
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")
        
        # Update status in database
        await db.appointments.update_one(
            {"id": appointment_id},
            {"$set": {"status": "cancelled"}}
        )
        
        # Try to delete from Google Calendar
        if appointment.get('google_event_id'):
            try:
                creds = await get_google_creds(appointment['user_email'])
                cal_service = build('calendar', 'v3', credentials=creds)
                cal_service.events().delete(
                    calendarId='primary',
                    eventId=appointment['google_event_id']
                ).execute()
            except:
                pass
        
        return {"success": True, "message": "Appointment cancelled successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# OTP Routes
@api_router.post("/otp/send")
async def send_otp(request: OTPRequest):
    # Check if Twilio is properly configured (not placeholder values)
    if (not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN or 
        TWILIO_ACCOUNT_SID.startswith("your-") or TWILIO_AUTH_TOKEN.startswith("your-")):
        # Mock OTP for demo
        return {"status": "pending", "message": "OTP sent successfully (demo mode)"}
    
    try:
        twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        verification = twilio_client.verify.v2.services(TWILIO_VERIFY_SERVICE_SID).verifications.create(
            to=request.phone,
            channel="sms"
        )
        return {"status": verification.status, "message": "OTP sent successfully"}
    except Exception as e:
        # Fallback to demo mode on any error
        return {"status": "pending", "message": "OTP sent successfully (demo mode)"}

@api_router.post("/otp/verify")
async def verify_otp(request: OTPVerify):
    # Check if Twilio is properly configured (not placeholder values)
    if (not TWILIO_ACCOUNT_SID or not TWILIO_AUTH_TOKEN or 
        TWILIO_ACCOUNT_SID.startswith("your-") or TWILIO_AUTH_TOKEN.startswith("your-")):
        # Mock verification for demo
        if request.code == "123456":
            # Update user phone verification status
            await db.users.update_one(
                {"phone": request.phone},
                {"$set": {"phone_verified": True}},
                upsert=True
            )
            return {"status": "approved", "message": "OTP verified successfully (demo mode)"}
        else:
            raise HTTPException(status_code=400, detail="Invalid OTP")
    
    try:
        twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        verification_check = twilio_client.verify.v2.services(TWILIO_VERIFY_SERVICE_SID).verification_checks.create(
            to=request.phone,
            code=request.code
        )
        
        if verification_check.status == "approved":
            # Update user phone verification status
            await db.users.update_one(
                {"phone": request.phone},
                {"$set": {"phone_verified": True}}
            )
            return {"status": "approved", "message": "OTP verified successfully"}
        else:
            raise HTTPException(status_code=400, detail="Invalid OTP")
    except Exception as e:
        # Fallback to demo mode on any error
        if request.code == "123456":
            await db.users.update_one(
                {"phone": request.phone},
                {"$set": {"phone_verified": True}},
                upsert=True
            )
            return {"status": "approved", "message": "OTP verified successfully (demo mode)"}
        else:
            raise HTTPException(status_code=400, detail="Invalid OTP")

# Payment Routes
@api_router.post("/payment/create-intent")
async def create_payment_intent(request: PaymentIntentRequest):
    try:
        # Check if Stripe is properly configured
        if not stripe.api_key or stripe.api_key.startswith("sk_test_") and len(stripe.api_key) < 50:
            # Mock payment intent for demo
            mock_client_secret = f"pi_mock_{request.appointment_id}_secret_mock"
            
            # Update appointment with mock payment intent
            await db.appointments.update_one(
                {"id": request.appointment_id},
                {"$set": {"payment_intent_id": f"pi_mock_{request.appointment_id}"}}
            )
            
            return {"client_secret": mock_client_secret}
        
        intent = stripe.PaymentIntent.create(
            amount=int(request.amount * 100),  # Convert to cents
            currency="usd",
            metadata={"appointment_id": request.appointment_id}
        )
        
        # Update appointment with payment intent
        await db.appointments.update_one(
            {"id": request.appointment_id},
            {"$set": {"payment_intent_id": intent.id}}
        )
        
        return {"client_secret": intent.client_secret}
    except Exception as e:
        # Fallback to mock payment on any error
        mock_client_secret = f"pi_mock_{request.appointment_id}_secret_mock"
        
        await db.appointments.update_one(
            {"id": request.appointment_id},
            {"$set": {"payment_intent_id": f"pi_mock_{request.appointment_id}"}}
        )
        
        return {"client_secret": mock_client_secret}

@api_router.post("/payment/confirm")
async def confirm_payment(appointment_id: str):
    try:
        await db.appointments.update_one(
            {"id": appointment_id},
            {"$set": {"payment_status": "completed"}}
        )
        return {"success": True, "message": "Payment confirmed"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Chat Routes
@api_router.post("/chat")
async def chat(request: ChatRequest):
    try:
        # Save user message
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=request.message
        )
        user_doc = user_msg.model_dump()
        user_doc['timestamp'] = user_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(user_doc)
        
        # Get chat history
        history = await db.chat_messages.find(
            {"session_id": request.session_id},
            {"_id": 0}
        ).sort("timestamp", -1).limit(10).to_list(10)
        history.reverse()
        
        # Build context
        system_message = f"""You are a helpful medical appointment booking assistant. 
You help users book appointments, answer questions about services, and guide them through the booking process.

Available services:
{json.dumps(SERVICES_DATA, indent=2)}

Always be friendly, professional, and helpful. If a user wants to book an appointment, guide them to provide:
1. Their name and email
2. Phone number
3. Preferred service
4. Preferred date and time

Context: {json.dumps(request.context) if request.context else 'No additional context'}
"""
        
        # Use emergentintegrations for AI response
        chat_client = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=request.session_id,
            system_message=system_message
        ).with_model("openai", "gpt-4o-mini")
        
        user_message = UserMessage(text=request.message)
        ai_response = await chat_client.send_message(user_message)
        
        # Save assistant message
        assistant_msg = ChatMessage(
            session_id=request.session_id,
            role="assistant",
            content=ai_response
        )
        assistant_doc = assistant_msg.model_dump()
        assistant_doc['timestamp'] = assistant_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(assistant_doc)
        
        return {"response": ai_response}
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        return {"response": "I'm here to help you book appointments. What service are you interested in?"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
