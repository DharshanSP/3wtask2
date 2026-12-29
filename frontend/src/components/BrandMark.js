import React from "react";

function BrandMark({ small = false }) {
  return (
    <span className={small ? "brand-mark small" : "brand-mark"}>
      <img src={`${process.env.PUBLIC_URL}/logo-mark.svg`} alt="" />
    </span>
  );
}

export default BrandMark;
