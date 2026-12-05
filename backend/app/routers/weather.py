import urllib.parse
import urllib.request
import json

from datetime import datetime
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(tags=["Weather"])

API_URL = "https://api.open-meteo.com/v1/forecast"


def weather_description(code):
    if code == 0:
        return "Clear sky", "sun"
    if code in (1, 2):
        return "Partly cloudy", "cloud"
    if code == 3:
        return "Overcast", "cloud"
    if code in (45, 48):
        return "Fog", "fog"
    if code in (51, 53, 55, 56, 57):
        return "Drizzle", "rain"
    if code in (61, 63, 65, 66, 67):
        return "Rain", "rain"
    if code in (71, 73, 75, 77):
        return "Snow", "snow"
    if code in (80, 81, 82):
        return "Rain showers", "rain"
    if code in (85, 86):
        return "Snow showers", "snow"
    if code in (95, 96, 99):
        return "Thunderstorm", "storm"
    return "Unknown", "cloud"


def compass_direction(degrees):
    directions = [
        "N", "NE", "E", "SE", "S", "SW", "W", "NW"
    ]
    return directions[int((float(degrees) + 22.5) / 45) % 8]


@router.get("/weather")
def get_weather(
    latitude: float = Query(33.6844, ge=-90, le=90),
    longitude: float = Query(73.0479, ge=-180, le=180),
    location: str = Query("Islamabad")
):
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "apparent_temperature,"
            "precipitation,"
            "rain,"
            "weather_code,"
            "wind_speed_10m,"
            "wind_direction_10m,"
            "surface_pressure,"
            "visibility"
        ),
        "daily": (
            "weather_code,"
            "temperature_2m_max,"
            "temperature_2m_min,"
            "precipitation_sum,"
            "precipitation_probability_max,"
            "relative_humidity_2m_mean,"
            "wind_speed_10m_max,"
            "uv_index_max,"
            "sunrise,"
            "sunset"
        ),
        "timezone": "Asia/Karachi",
        "forecast_days": 7,
    }

    url = API_URL + "?" + urllib.parse.urlencode(params)

    request = urllib.request.Request(
        url,
        headers={"User-Agent": "PaaniPact/1.0"}
    )

    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            payload = json.loads(response.read().decode("utf-8"))

        current_data = payload["current"]
        daily = payload["daily"]

        condition, icon = weather_description(
            int(current_data["weather_code"])
        )

        current = {
            "temperature": round(current_data["temperature_2m"], 1),
            "feelsLike": round(current_data["apparent_temperature"], 1),
            "condition": condition,
            "icon": icon,
            "humidity": current_data["relative_humidity_2m"],
            "rainProbability": daily["precipitation_probability_max"][0] or 0,
            "windSpeed": current_data["wind_speed_10m"],
            "windDirection": compass_direction(
                current_data["wind_direction_10m"]
            ),
            "uvIndex": daily["uv_index_max"][0],
            "pressure": round(current_data["surface_pressure"], 1),
            "visibilityKm": round(
                (current_data["visibility"] or 0) / 1000, 1
            ),
            "sunrise": daily["sunrise"][0].split("T")[-1],
            "sunset": daily["sunset"][0].split("T")[-1],
        }

        forecast = []

        for i, forecast_date in enumerate(daily["time"]):
            day_condition, day_icon = weather_description(
                int(daily["weather_code"][i])
            )

            forecast.append({
                "date": forecast_date,
                "high": daily["temperature_2m_max"][i],
                "low": daily["temperature_2m_min"][i],
                "condition": day_condition,
                "icon": day_icon,
                "rainProbability": daily["precipitation_probability_max"][i] or 0,
                "rainfallMm": daily["precipitation_sum"][i] or 0,
                "humidity": daily["relative_humidity_2m_mean"][i] or 0,
                "windSpeed": daily["wind_speed_10m_max"][i] or 0,
            })

        return {
            "location": location,
            "updatedAt": datetime.now().astimezone().isoformat(),
            "current": current,
            "forecast": forecast,
            "alerts": [],
        }

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Weather service unavailable: {str(exc)}"
        )
