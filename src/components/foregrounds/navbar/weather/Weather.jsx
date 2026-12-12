import { useForecast } from "../../../../hooks/useLiveData";
import {Text, Box} from "@chakra-ui/react";

import { getIconForWeather } from "../../../utilities/Weather";

// adds little temp and weather icon to the navbar. Just a little QoL addition.

const Weather = () => {
    const now = useForecast()?.[0];
    const weather = now && {
        temperature: now.temperature,
        icon: getIconForWeather(now.shortForecast, now.isDaytime)
    };

    return (
        <>
            {weather ? (
                <Box 
                    display={"flex"} 
                    flexDirection={"row"} 
                    alignItems={"center"} 
                    justifyContent={"space-around"} 
                    bg={"var(--background-secondary)"} 
                    borderRadius={"xl"}
                    padding={"6px 6px"}
                >
                    <Text fontSize={"large"} padding={"0 6px"}>{weather.temperature}°</Text>
                    <Text fontSize={"large"} padding={"0 6px"}><i className={`bi ${weather.icon}`}></i></Text>
                </Box>
            ) : (
                <Text>Loading...</Text>
            )}
        </>
    );
};

export default Weather;