import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
    const { user } = useAuth();
    const [cart, setCart] = useState([]);

    // Load cart from localStorage when user changes
    useEffect(() => {
        if (user) {
            const storedCart = localStorage.getItem(`user_cart_${user.id}`);
            if (storedCart) {
                setCart(JSON.parse(storedCart));
            } else {
                setCart([]);
            }
        } else {
            setCart([]);
        }
    }, [user]);

    // Save cart to localStorage whenever it changes
    useEffect(() => {
        if (user) {
            localStorage.setItem(`user_cart_${user.id}`, JSON.stringify(cart));
        }
    }, [cart, user]);

    const addToCart = (product, quantity = 1) => {
        if (!user) return false;

        setCart(prevCart => {
            const existingItemIndex = prevCart.findIndex(item => item.id === product.id);
            if (existingItemIndex > -1) {
                // Update quantity if item exists
                const newCart = [...prevCart];
                newCart[existingItemIndex].quantity += quantity;
                return newCart;
            } else {
                // Add new item
                return [...prevCart, { ...product, quantity }];
            }
        });
        return true;
    };

    const removeFromCart = (productId) => {
        setCart(prevCart => prevCart.filter(item => item.id !== productId));
    };

    const updateQuantity = (productId, quantity) => {
        if (quantity < 1) return;
        setCart(prevCart => 
            prevCart.map(item => 
                item.id === productId ? { ...item, quantity } : item
            )
        );
    };

    const clearCart = () => {
        setCart([]);
    };

    const getCartTotal = () => {
        return cart.reduce((total, item) => total + (item.usdtPrice * item.quantity), 0);
    };

    const getCartCount = () => {
        return cart.reduce((count, item) => count + item.quantity, 0);
    };

    return (
        <CartContext.Provider value={{ 
            cart, 
            addToCart, 
            removeFromCart, 
            updateQuantity, 
            clearCart, 
            getCartTotal,
            getCartCount
        }}>
            {children}
        </CartContext.Provider>
    );
};
