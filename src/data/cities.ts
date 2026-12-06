/**
 * Yurt dışında elle seçilebilen şehirler (iftar sayacı için; konum izni verilmediğinde).
 * Türkiye için il ve ilçe listesi tr-places.json içindedir.
 */
export interface City {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

const c = (name: string, country: string, latitude: number, longitude: number, timeZone: string): City => ({ name, country, latitude, longitude, timeZone });

export const CITIES: readonly City[] = [
  c('Amsterdam', 'NL', 52.37, 4.9, 'Europe/Amsterdam'),
  c('Baku', 'AZ', 40.41, 49.87, 'Asia/Baku'),
  c('Berlin', 'DE', 52.52, 13.4, 'Europe/Berlin'),
  c('Brussels', 'BE', 50.85, 4.35, 'Europe/Brussels'),
  c('Cairo', 'EG', 30.04, 31.24, 'Africa/Cairo'),
  c('Casablanca', 'MA', 33.57, -7.59, 'Africa/Casablanca'),
  c('Chicago', 'US', 41.88, -87.63, 'America/Chicago'),
  c('Cologne', 'DE', 50.94, 6.96, 'Europe/Berlin'),
  c('Dhaka', 'BD', 23.81, 90.41, 'Asia/Dhaka'),
  c('Doha', 'QA', 25.29, 51.53, 'Asia/Qatar'),
  c('Dubai', 'AE', 25.2, 55.27, 'Asia/Dubai'),
  c('Frankfurt', 'DE', 50.11, 8.68, 'Europe/Berlin'),
  c('Hamburg', 'DE', 53.55, 9.99, 'Europe/Berlin'),
  c('Houston', 'US', 29.76, -95.37, 'America/Chicago'),
  c('Islamabad', 'PK', 33.68, 73.05, 'Asia/Karachi'),
  c('Jakarta', 'ID', -6.21, 106.85, 'Asia/Jakarta'),
  c('Jeddah', 'SA', 21.49, 39.19, 'Asia/Riyadh'),
  c('Karachi', 'PK', 24.86, 67.0, 'Asia/Karachi'),
  c('Kuala Lumpur', 'MY', 3.14, 101.69, 'Asia/Kuala_Lumpur'),
  c('Kuwait City', 'KW', 29.38, 47.99, 'Asia/Kuwait'),
  c('Lahore', 'PK', 31.52, 74.36, 'Asia/Karachi'),
  c('Lefkoşa', 'CY', 35.19, 33.38, 'Asia/Nicosia'),
  c('London', 'GB', 51.51, -0.13, 'Europe/London'),
  c('Los Angeles', 'US', 34.05, -118.24, 'America/Los_Angeles'),
  c('Mecca', 'SA', 21.39, 39.86, 'Asia/Riyadh'),
  c('Medina', 'SA', 24.47, 39.61, 'Asia/Riyadh'),
  c('Munich', 'DE', 48.14, 11.58, 'Europe/Berlin'),
  c('New York', 'US', 40.71, -74.01, 'America/New_York'),
  c('Paris', 'FR', 48.86, 2.35, 'Europe/Paris'),
  c('Riyadh', 'SA', 24.71, 46.68, 'Asia/Riyadh'),
  c('Rotterdam', 'NL', 51.92, 4.48, 'Europe/Amsterdam'),
  c('Sarajevo', 'BA', 43.86, 18.41, 'Europe/Sarajevo'),
  c('Singapore', 'SG', 1.35, 103.82, 'Asia/Singapore'),
  c('Stockholm', 'SE', 59.33, 18.07, 'Europe/Stockholm'),
  c('Sydney', 'AU', -33.87, 151.21, 'Australia/Sydney'),
  c('Toronto', 'CA', 43.65, -79.38, 'America/Toronto'),
  c('Vienna', 'AT', 48.21, 16.37, 'Europe/Vienna'),
  c('Zurich', 'CH', 47.37, 8.54, 'Europe/Zurich'),
];
