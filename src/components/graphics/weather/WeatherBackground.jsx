import React from "react";
import { useForecast } from '../../../hooks/useLiveData';

import Snowfall from 'react-snowfall';
import ReactRain from 'react-rain-animation';

import 'react-rain-animation/lib/style.css';

import { Box } from "@chakra-ui/react";


// Does the rain and snow and stuff. Looks cool, could be awful, currently beta feature. 
// I honestly haven't tested this! 


const getCondition = (forecast) => {
    const shortForecast = forecast.toLowerCase();
    if (shortForecast.includes("thunder") || shortForecast.includes("t-storm")) {
        return "rain"; // thunderstorm
    } else if (shortForecast.includes("blizzard") || shortForecast.includes("snow") || shortForecast.includes("flurry")) {
        return "snow";
    } else if (shortForecast.includes("sleet") || shortForecast.includes("ice pellets")) {
        return "sleet";
    } else if (shortForecast.includes("rain") || shortForecast.includes("shower") || shortForecast.includes("drizzle")) {
        return "rain";
    } else if (shortForecast.includes("cloudy")) {
        return "cloudy";
    } else if (shortForecast.includes("sunny") || shortForecast.includes("clear")) {
        return "clear";
    }
    return "unknown"; // any forecast we didn't expect
};

const Weather = () => {
    const now = useForecast()?.[0];
    const weather = now && { condition: getCondition(now.shortForecast) };

    if (!weather) {
        return null; // or a loading spinner
    }
    return (
        <Box height="100vh" width="100vw" position="fixed" top="0" left="0" pointerEvents="none">
            {weather.condition === 'snow' && <Snowfall color="white" snowflakeCount={200} />}
            {weather.condition === 'rain' && <ReactRain numDrops={100} />}
            {weather.condition === 'sleet' && <ReactRain numDrops={100} rainColor="white" />}
        </Box>
    );
}

export default Weather;