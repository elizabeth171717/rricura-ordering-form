import React, { useState, useContext } from "react";
import { CartContext } from "../../Cartcontext/CartContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShoppingCart, faHome, faUser } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import "./Navigation.css";
import CartDrawer from "../CartDrawer/CartDrawer";
import CT from "../../assets/ct.png";
const Navigation = () => {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { cartCount } = useContext(CartContext); // comes straight from context

  return (
    <>
    <div className="marquee">
      <div className="marquee-content">
    ORDER TAMALES FOR YOUR CHRISTMAS DINNER TODAY! ENJOY AUTHENTIC MEXICAN FLAVOR WITH RRICURA, SERVING OUR BROOKHAVEN & ATLANTA NEIGHBORS!!! 🎄🫔
      </div>
    </div>
      <div className="navigation">
        <Link to="/">
          <img className="logo" src="/logo.png" alt="Logo" />
           
        </Link>
          <img  style={{ width: "30px" }}
                src={CT}
                alt=""

              />
              
        <div className="icons-container">
          <Link to="/OnlineOrdering" className="nav-link order-link-text">
            ORDER ONLINE
          </Link>

          <Link to="/" className="nav-link">
            <FontAwesomeIcon icon={faHome} style={{ fontSize: "1.5rem" }} />
          </Link>

          <Link
  to="/rewards"
  className="nav-link"
  aria-label="Rricura Rewards"
  title="Rricura Rewards"
>
  <FontAwesomeIcon icon={faUser} style={{ fontSize: "1.5rem" }} />
</Link>

          <div
            className="nav-cart-link"
            onClick={() => setIsCartOpen(true)}
            style={{ cursor: "pointer" }}
          >
            <div className="cart-icon-container">
              <FontAwesomeIcon
                icon={faShoppingCart}
                style={{ fontSize: "1.5rem" }}
              />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Slide-out cart drawer */}
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
};

export default Navigation;
