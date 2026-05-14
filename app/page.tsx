import Image from "next/image";
import App from "./app";
import ArbaitorTracker from "./app";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <ArbaitorTracker />;
    </div>
  );
}
