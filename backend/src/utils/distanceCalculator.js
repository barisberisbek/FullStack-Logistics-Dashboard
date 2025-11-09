const axios = require('axios');

// Distance database for major cities (in km from Muğla)
// This simulates Google Maps API - replace with actual API in production
const DISTANCE_DATABASE = {
    // Germany
    'Berlin, Germany': 3000,
    'Munich, Germany': 2500,
    'Hamburg, Germany': 3200,
    'Frankfurt, Germany': 2700,
    'Cologne, Germany': 2800,
    
    // Turkey (Domestic)
    'Istanbul, Turkey': 650,
    'Ankara, Turkey': 550,
    'Izmir, Turkey': 200,
    'Antalya, Turkey': 280,
    'Bursa, Turkey': 500,
    'Adana, Turkey': 850,
    
    // Other European Cities
    'Paris, France': 2900,
    'London, United Kingdom': 3300,
    'Rome, Italy': 1800,
    'Madrid, Spain': 3400,
    'Amsterdam, Netherlands': 2950,
    'Vienna, Austria': 2100,
    'Brussels, Belgium': 2950,
    'Athens, Greece': 850,
    
    // Asian Cities
    'Moscow, Russia': 2500,
    'Dubai, United Arab Emirates': 3200,
    'Beijing, China': 7500,
    'Tokyo, Japan': 9200,
    'New Delhi, India': 4800,
    'Singapore, Singapore': 8500,
    
    // American Cities
    'New York, United States': 9000,
    'Los Angeles, United States': 12000,
    'Toronto, Canada': 8500,
    'Mexico City, Mexico': 11000,
    'São Paulo, Brazil': 10500,
    
    // Other Cities
    'Sydney, Australia': 14000,
    'Cairo, Egypt': 1500,
    'Johannesburg, South Africa': 8000,
    'Tel Aviv, Israel': 1100
};

async function calculateDistance(origin, destination) {
    // Check if we have Google Maps API key
    if (process.env.GOOGLE_MAPS_API_KEY && process.env.GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key_here') {
        try {
            // Real Google Maps API implementation
            const response = await axios.get(
                'https://maps.googleapis.com/maps/api/distancematrix/json',
                {
                    params: {
                        origins: origin,
                        destinations: destination,
                        units: 'metric',
                        key: process.env.GOOGLE_MAPS_API_KEY
                    }
                }
            );
            
            if (response.data.status === 'OK' && 
                response.data.rows[0].elements[0].status === 'OK') {
                // Convert meters to kilometers
                return Math.round(response.data.rows[0].elements[0].distance.value / 1000);
            }
        } catch (error) {
            console.log('Google Maps API error, falling back to database:', error.message);
        }
    }
    
    // Fallback to our distance database
    const distance = DISTANCE_DATABASE[destination];
    
    if (distance) {
        return distance;
    }
    
    // If city not found, estimate based on country
    const country = destination.split(',')[1]?.trim();
    
    // Default distances by region
    const regionDistances = {
        'Turkey': 500,
        'Germany': 2800,
        'France': 2900,
        'Italy': 1900,
        'Spain': 3300,
        'United Kingdom': 3300,
        'Greece': 900,
        'Netherlands': 2950,
        'Belgium': 2950,
        'Austria': 2100,
        'Switzerland': 2400,
        'Poland': 2300,
        'Russia': 2500,
        'United States': 10000,
        'Canada': 9000,
        'Brazil': 10500,
        'China': 7500,
        'Japan': 9200,
        'India': 4800,
        'Australia': 14000,
        'United Arab Emirates': 3200,
        'Egypt': 1500,
        'South Africa': 8000
    };
    
    const estimatedDistance = regionDistances[country] || 5000; // Default 5000km for unknown
    
    // Add some variation (±10%)
    const variation = Math.random() * 0.2 - 0.1; // -10% to +10%
    return Math.round(estimatedDistance * (1 + variation));
}

module.exports = {
    calculateDistance,
    DISTANCE_DATABASE
};
