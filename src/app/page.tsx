import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <h2 className="text-2xl font-bold mb-4 text-black">Welcome to PizzaHub</h2>
      <p className="text-2xl font-bold mb-4 text-black">coming soon...</p>
      <Image
        src="https://images.unsplash.com/photo-1682685794700-1f3e7c5b8d4e?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1170&q=80"
        alt="Pizza Image"
        width={500}
        height={500}
        className="rounded-lg shadow-lg"
      />
    </div>
  );
}
