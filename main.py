import joblib
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Literal
from fastapi.middleware.cors import CORSMiddleware

model = joblib.load('_Mental_Health_Model.pkl')

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class studentData(BaseModel):
    age                     : int = Field(..., ge=10,le=100)
    gender                  : Literal['Male', 'Female']
    country                 : str
    academic_level          : Literal['Undergraduate', 'Graduate', 'High School']
    most_used_plateform     : Literal['Facebook', 'Linkedin', ' Instagram', 'Snapchat', 'Twitter','Youtube', 'TikTok', 'Line', 'kakaoTalk', 'Vkontakte', 'WhatsApp', 'Wechat']
    purpose_of_use          : Literal['Networking', 'Education', 'Entertainment', 'High']
    avg_daily_usage_hours   : float = Field(..., ge=0, le=24)
    daily_unlocks           : int = Field(..., ge=0)
    study_hours             : float = Field(..., ge=0, le=24)
    physical_actrivity_hours: float = Field(..., ge=0, le=24)
    sleep_hours_per_night   : float = Field(..., ge=0, le=24)
    stress_level            : Literal['Medium', 'Low', 'Very High', 'High']

class Predictionoutput(BaseModel):
    prediction:str
    prediction_mental_health_score:float





@app.get('/')
def greet():
    return{'Welcome yuvraj singh bundela'} 
Top_countries = ['Other', 'India', 'USA', 'Canada', 'Australia', 'UK', 'Germany', 'Mexico', 'Turkey', 'France' ]

@app.post('/predict', response_model=Predictionoutput)
def predict(data: studentData):


    country_group = data.country if data.country in Top_countries else "other"

    input_row =pd.DataFrame([{
        'Age'                              :data.age,
         'Gender'                          :data.gender,
         'Country'                         :data.country,
         'Academic_Level'                  :data.academic_level ,
         'Most_Used_Platform'              :data.most_used_plateform,
         'Purpose_Of_Use'                  :data.purpose_of_use,
         'Avg_Daily_Usage_Hours'           :data.avg_daily_usage_hours,
         'Daily_Unlocks'                   :data.daily_unlocks,
         'Study_Hours'                     :data.study_hours,
         'Physical_Activity_Hours'         :data.physical_actrivity_hours,
         'Sleep_Hours_Per_Night'           :data.sleep_hours_per_night,
         'Stress_Level'                    :data.stress_level,
         'Grouped_country'                 :country_group
         
    }])


    predicition = model.predict(input_row)[0]
    return Predictionoutput(
    prediction=str(predicition),
    prediction_mental_health_score=round(float(predicition), 2)
)
    
        

    