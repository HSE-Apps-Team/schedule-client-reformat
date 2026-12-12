import {Text, Box} from "@chakra-ui/react";

const EventKey = ({ eventTypes }) => {
    return (
        <Box 
            p={4} 
            borderRadius={10} 
            // bgColor="var(--background-secondary)"
            >
            <Text fontSize={"lg"} mb={2}>Event Types</Text>
            {eventTypes.length === 0 ? (
                <Text>No event types found.</Text>
            ) : (
                eventTypes.map(type => (
                    <Box key={type._id} display="flex" alignItems="center" mb={2}>
                        <Box width="12px" height="12px" borderRadius="full" bgColor={type.color} mr={2} />
                        <Text fontSize={"md"}>{type.name}</Text>
                    </Box>
                ))
            )}
        </Box>
    );
};

export default EventKey;