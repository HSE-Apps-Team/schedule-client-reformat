import { useEffect } from 'react'
import { useForecast, useLiveData } from "../../../hooks/useLiveData";
import CurrentWeather from "./CurrentWeather";
import Forecast from "./Forecast";

import {Box, Text} from "@chakra-ui/react"

// Weather component displays current weather and forecast
// The data comes from useLiveData, which is shared with the rest of the app
// i think it is good, but could use some improvements

const Weather = ({loading, setLoading}) => {
    // Weather component logic

    const { weather: response, error } = useLiveData();
    const weather = useForecast();
    const isLoading = !response && !error;

    useEffect(() => {
        if (!isLoading) setLoading(false);
    }, [isLoading, setLoading]);

    // Don't render content while still loading
    if (isLoading) {
        return null; // Let Views component handle loading display
    }

    if (error) {
        return (
            <Box height={"100%"} display="flex" alignItems="center" justifyContent="center">
                <Text color="red.500" textAlign="center">
                    Failed to load weather data
                </Text>
            </Box>
        );
    }

    return (
        <Box 
            height={"100%"} 
            overflowY={"auto"} 
            width={"40%"}
            minWidth={"400px"}
            sx={{
                '&::-webkit-scrollbar': {
                    display: 'none'
                },
                msOverflowStyle: 'none',  // IE and Edge
                scrollbarWidth: 'none',   // Firefox
            }}
        >
            {weather && weather.length > 0 ? (
                <>
                    <CurrentWeather weather={weather[0]} />
                    <ul>
                        {weather.slice(1, 6).map((period) => (
                            <Forecast key={period.id} period={period} />
                        ))}
                    </ul>
                </>
            ) : (
                <Box display="flex" alignItems="center" justifyContent="center" height="100%">
                    <Text>No weather data available</Text>
                </Box>
            )}
        </Box>
    )

};

export default Weather;