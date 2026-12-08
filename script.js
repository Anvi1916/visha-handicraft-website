const cartKey = "vishaHandicraftCart";
let cart = JSON.parse(localStorage.getItem(cartKey)) || [];
let activeDiscount = Number(sessionStorage.getItem("vishaDiscount")) || 0;
let couponCode = sessionStorage.getItem("vishaCoupon") || "";
let wheelRotation = 0;
const maximumWheelSpins = 2;
let wheelSpinsUsed = Number(sessionStorage.getItem("vishaWheelSpinsUsed")) || 0;

// Clear legacy saved offers from older versions; a fresh visit starts with no discount.
localStorage.removeItem("vishaDiscount");
localStorage.removeItem("vishaCoupon");

// Refresh prices already stored in the browser's cart after the confirmed price update.
for (let i = 0; i < cart.length; i++) {
    const itemName = cart[i].name.toLowerCase();
    if (itemName.includes("mobile sling bag") || itemName.includes("bag")) {
        cart[i].price = 699;
    } else if (itemName.includes("bedsheet")) {
        cart[i].price = 1599;
    } else if (itemName.includes("suit") || itemName.includes("dress material")) {
        cart[i].price = 2499;
    }
}
localStorage.setItem(cartKey, JSON.stringify(cart));

function saveCart() {
    localStorage.setItem(cartKey, JSON.stringify(cart));
    sessionStorage.setItem("vishaDiscount", String(activeDiscount));
    sessionStorage.setItem("vishaCoupon", couponCode);
    renderCart();
}

function renderCart() {
    const countElement = document.getElementById("cartCount");
    const itemsElement = document.getElementById("cartItems");
    if (!itemsElement) return;

    let count = 0;
    let subtotal = 0;
    let output = "";

    for (let i = 0; i < cart.length; i++) {
        count += cart[i].quantity;
        subtotal += cart[i].price * cart[i].quantity;
        output += `<div class="cart-row">
            <img src="${cart[i].image}" alt="${cart[i].name}">
            <div>
                <h4>${cart[i].name}</h4>
                <p>${cart[i].price > 0 ? "₹" + cart[i].price : "Price to be confirmed"}</p>
                <div class="quantity-controls">
                    <button onclick="changeQuantity(${i}, -1)">−</button>
                    <span>${cart[i].quantity}</span>
                    <button onclick="changeQuantity(${i}, 1)">+</button>
                    <button class="remove-button" onclick="removeItem(${i})">Remove</button>
                </div>
            </div>
        </div>`;
    }

    if (countElement) countElement.textContent = count;
    itemsElement.innerHTML = output || "<p>Your cart is empty.</p>";

    const discount = Math.round(subtotal * activeDiscount / 100);
    const total = subtotal - discount;
    const subtotalElement = document.getElementById("cartSubtotal");
    const discountElement = document.getElementById("cartDiscount");
    const totalElement = document.getElementById("cartTotal");
    if (subtotalElement) subtotalElement.textContent = "₹" + subtotal;
    if (discountElement) discountElement.textContent = "₹" + discount + (activeDiscount ? " (" + activeDiscount + "%)" : "");
    if (totalElement) totalElement.textContent = "₹" + total;
}

function resetWheelOffer() {
    activeDiscount = 0;
    couponCode = "";
    sessionStorage.removeItem("vishaDiscount");
    sessionStorage.removeItem("vishaCoupon");
    const result = document.getElementById("couponResult");
    if (result) result.classList.remove("show");
    updateSpinAvailability();
}


function updateSpinAvailability() {
    const spinButton = document.getElementById("spinButton");
    const attemptsText = document.getElementById("spinAttempts");
    const spinsRemaining = Math.max(0, maximumWheelSpins - wheelSpinsUsed);

    if (attemptsText) {
        attemptsText.textContent = spinsRemaining + (spinsRemaining === 1 ? " spin remaining" : " spins remaining");
    }
    if (spinButton) {
        spinButton.disabled = spinsRemaining === 0;
        if (spinsRemaining === 0) {
            spinButton.textContent = "NO SPINS LEFT";
        } else if (wheelSpinsUsed === 0) {
            spinButton.textContent = "SPIN THE WHEEL";
        } else {
            spinButton.textContent = "SPIN AGAIN (" + spinsRemaining + " LEFT)";
        }
    }
}

function addToCart(name, image, price) {
    resetWheelOffer();
    let found = false;
    for (let i = 0; i < cart.length; i++) {
        if (cart[i].name === name) {
            cart[i].quantity++;
            found = true;
        }
    }
    if (!found) cart.push({ name: name, image: image, price: Number(price) || 0, quantity: 1 });
    saveCart();
    openCart();
}

function changeQuantity(index, amount) {
    resetWheelOffer();
    cart[index].quantity += amount;
    if (cart[index].quantity < 1) cart[index].quantity = 1;
    saveCart();
}

function removeItem(index) {
    resetWheelOffer();
    cart.splice(index, 1);
    saveCart();
}

function openCart() {
    const drawer = document.getElementById("cartDrawer");
    const overlay = document.getElementById("drawerOverlay");
    if (drawer) drawer.classList.add("open");
    if (overlay) overlay.classList.add("show");
}

function closeCart() {
    const drawer = document.getElementById("cartDrawer");
    const overlay = document.getElementById("drawerOverlay");
    if (drawer) drawer.classList.remove("open");
    if (overlay) overlay.classList.remove("show");
}

document.addEventListener("DOMContentLoaded", function () {
    renderCart();

    const openButton = document.getElementById("openCart");
    const closeButton = document.getElementById("closeCart");
    const overlay = document.getElementById("drawerOverlay");
    if (openButton) openButton.addEventListener("click", openCart);
    if (closeButton) closeButton.addEventListener("click", closeCart);
    if (overlay) overlay.addEventListener("click", closeCart);

    const addButtons = document.querySelectorAll(".add-cart-button");
    for (let i = 0; i < addButtons.length; i++) {
        addButtons[i].addEventListener("click", function () {
            addToCart(
                this.getAttribute("data-name"),
                this.getAttribute("data-image"),
                this.getAttribute("data-price")
            );
        });
    }

    const checkoutButton = document.getElementById("spinButton");
    if (checkoutButton) checkoutButton.addEventListener("click", spinWheel);
    const copyButton = document.getElementById("copyCoupon");
    if (copyButton) copyButton.addEventListener("click", function () {
        if (!couponCode) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(couponCode).then(function () {
                document.getElementById("copyMessage").textContent = "Coupon copied!";
            });
        } else {
            document.getElementById("copyMessage").textContent = "Select and copy: " + couponCode;
        }
    });
    updateSpinAvailability();
    updateCheckout();
});

function spinWheel() {
    if (wheelSpinsUsed >= maximumWheelSpins) {
        updateSpinAvailability();
        alert("You have used both of your spins for this visit.");
        return;
    }
    if (cart.length === 0) {
        alert("Your cart is empty. Add a product before checkout.");
        return;
    }
    const wheel = document.getElementById("wheel");
    const result = document.getElementById("couponResult");
    const codeText = document.getElementById("couponCode");
    const discountText = document.getElementById("discountText");
    const spinButton = document.getElementById("spinButton");

    // These eight values appear on the wheel in the same clockwise order.
    const possibleDiscounts = [5, 10, 15, 20, 30, 25, 40, 5];
    const selectedIndex = Math.floor(Math.random() * possibleDiscounts.length);
    const selected = possibleDiscounts[selectedIndex];
    wheelSpinsUsed++;
    sessionStorage.setItem("vishaWheelSpinsUsed", String(wheelSpinsUsed));
    const segmentCenter = selectedIndex * 45 + 22.5;
    const extraRotation = (360 - ((wheelRotation + segmentCenter) % 360)) % 360;
    const rotation = wheelRotation + 1800 + extraRotation;
    wheelRotation = rotation;

    wheel.style.transform = "rotate(" + rotation + "deg)";
    spinButton.disabled = true;
    spinButton.textContent = "Spinning...";
    result.classList.remove("show");

    setTimeout(function () {
        activeDiscount = selected;
        couponCode = "VISHA" + selected + "-" + Math.floor(1000 + Math.random() * 9000);
        sessionStorage.setItem("vishaDiscount", String(activeDiscount));
        sessionStorage.setItem("vishaCoupon", couponCode);
        discountText.textContent = selected + "% off your cart";
        codeText.textContent = couponCode;
        result.classList.add("show");
        updateSpinAvailability();
        renderCart();
        updateCheckout();
    }, 4100);
}

function updateCheckout() {
    const itemsBox = document.getElementById("checkoutItems");
    if (!itemsBox) return;
    let subtotal = 0;
    let output = "";
    for (let i = 0; i < cart.length; i++) {
        subtotal += cart[i].price * cart[i].quantity;
        output += "<p>" + cart[i].name + " × " + cart[i].quantity + "</p>";
    }
    itemsBox.innerHTML = output || "<p>Your cart is empty. Please return to collections.</p>";
    const discount = Math.round(subtotal * activeDiscount / 100);
    document.getElementById("checkoutSubtotal").textContent = subtotal ? "₹" + subtotal : "To be confirmed";
    document.getElementById("checkoutDiscount").textContent = discount ? "₹" + discount : (activeDiscount ? activeDiscount + "%" : "₹0");
    document.getElementById("checkoutTotal").textContent = subtotal ? "₹" + (subtotal - discount) : "To be confirmed";
    const deliveryCharge = document.getElementById("deliveryCharge");
    if (deliveryCharge) deliveryCharge.textContent = "To be confirmed";
    const form = document.getElementById("deliveryForm");
    if (form && !form.dataset.bound) {
        form.dataset.bound = "yes";
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            if (cart.length === 0) { alert("Your cart is empty. Please add an item first."); return; }
            const name = document.getElementById("customerName").value;
            const mobile = document.getElementById("customerMobile").value;
            const house = document.getElementById("houseNumber").value;
            const locality = document.getElementById("locality").value;
            const landmark = document.getElementById("landmark").value;
            const pin = document.getElementById("pinCode").value;
            const instructions = document.getElementById("deliveryInstructions").value;
            let message = "Hello Visha Handicraft, I would like to place this order:\n\n";
            for (let i = 0; i < cart.length; i++) message += cart[i].name + " x " + cart[i].quantity + " — ₹" + (cart[i].price * cart[i].quantity) + "\n";
            const sub = cart.reduce(function (sum, item) { return sum + item.price * item.quantity; }, 0);
            const discountAmount = Math.round(sub * activeDiscount / 100);
            message += "\nSubtotal: ₹" + sub + "\nDiscount: ₹" + discountAmount + "\nDelivery: Please confirm\nEstimated total before delivery: ₹" + (sub - discountAmount);
            if (couponCode) message += "\nCoupon: " + couponCode;
            message += "\n\nDELIVERY DETAILS\nName: " + name + "\nMobile: " + mobile + "\nHouse/Flat: " + house + "\nArea/Locality: " + locality + "\nLandmark: " + landmark + "\nPIN: " + pin + "\nInstructions: " + instructions;
            document.getElementById("orderFormMessage").textContent = "Opening WhatsApp with your order details…";
            window.open("https://wa.me/919988581838?text=" + encodeURIComponent(message), "_blank");
        });
    }
}
