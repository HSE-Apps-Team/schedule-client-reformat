import React, { useEffect, useState } from "react";

import {
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  useDisclosure,
} from "@chakra-ui/react";
import { useLiveData } from "../../../hooks/useLiveData";

// creates the announcements component, which displays important messages to the user, from the admin app. Idk how this works ngl, but it works.

const Announcements = () => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [message, setMessage] = useState(null);
  const { announcement } = useLiveData();

  // Show each announcement once. Also runs when a new one arrives while the app is open.
  useEffect(() => {
    if (announcement?._id && localStorage.getItem("announcement") !== announcement._id) {
      setMessage(announcement);
      onOpen();
      localStorage.setItem("announcement", announcement._id);
    }
  }, [announcement, onOpen]);

  if (message) {
    return (
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{message.Title}</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <h1 style={{ whiteSpace: "pre-line" }}> {message.Content}</h1>
            <br></br>
          </ModalBody>

          <ModalFooter>
            <Button colorScheme="blue" mr={3} onClick={onClose}>
              Ok
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    );
  }
  return null;
};

export default Announcements;
