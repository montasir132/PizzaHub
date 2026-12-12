export const FAQ_CATEGORIES = ["General", "Ordering", "Delivery", "Payment", "Account", "Vendor"] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];
export type FaqItem = { id: string; category: FaqCategory; q: string; a: string };
export const FAQS: FaqItem[] = [
  { id: "what-is", category: "General", q: "What is PizzaHub?", a: "PizzaHub is an online platform where you can browse pizza menus from vendors and place orders." },
  { id: "contact-support", category: "General", q: "How do I contact customer support?", a: "Use the form on our Contact page. Include your order details if your question is about an order." },
  { id: "place-order", category: "Ordering", q: "How can I place an order?", a: "Open Browse Menu, add the items you want to your cart, then follow the checkout steps to place your order." },
  { id: "after-order", category: "Ordering", q: "What happens after placing an order?", a: "Your order is passed to the vendor. You can follow its status from your account." },
  { id: "cancel-order", category: "Ordering", q: "Can I cancel my order?", a: "Whether an order can be cancelled depends on its status. Check the order in your account, or contact support and include your order details." },
  { id: "track-order", category: "Delivery", q: "How can I track my order?", a: "Open your order in your account to see its current status." },
  { id: "delivery-time", category: "Delivery", q: "How long will delivery take?", a: "Timing depends on the vendor and your order. PizzaHub does not guarantee a specific delivery time." },
  { id: "payment-options", category: "Payment", q: "How do I pay for my order?", a: "The payment options available are shown at checkout." },
  { id: "create-account", category: "Account", q: "How do I create an account?", a: "Choose Sign Up in the navigation bar and follow the steps. Where Google sign-in is offered, you can use it instead." },
  { id: "become-vendor", category: "Vendor", q: "How can I become a vendor?", a: "Vendor features are available to accounts with a vendor role. Contact us through the Contact page to ask how to become one." },
  { id: "manage-menu", category: "Vendor", q: "How can I manage my menu items?", a: "Vendors manage their menu items, such as adding, editing and removing them, from their vendor dashboard." },
];
