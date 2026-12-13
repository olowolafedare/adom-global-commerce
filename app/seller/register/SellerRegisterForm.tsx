"use client";

import { useState, useEffect } from "react";

export function SellerRegisterForm() {
  const [sellerType, setSellerType] = useState<"individual" | "business">("individual");

  useEffect(() => {
    const typeRadios = document.querySelectorAll<HTMLInputElement>('input[name="sellerTypeRadio"]');
    const sellerTypeInput = document.getElementById("sellerType") as HTMLInputElement;
    const individualFields = document.getElementById("individualFields");
    const businessFields = document.getElementById("businessFields");

    typeRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        const value = radio.value as "individual" | "business";
        setSellerType(value);
        if (sellerTypeInput) sellerTypeInput.value = value;
        if (individualFields && businessFields) {
          if (value === "individual") {
            individualFields.classList.remove("hidden");
            businessFields.classList.add("hidden");
          } else {
            individualFields.classList.add("hidden");
            businessFields.classList.remove("hidden");
          }
        }
      });
    });
  }, []);

  return null;
}