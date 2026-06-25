import { type HTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";
import { clsx } from "clsx";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  hover?: boolean;
}

export function Card({ children, className, hover = false, ...props }: CardProps) {
  return (
    <div
      className={twMerge(
        clsx(
          "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm",
          hover && "transition-all duration-200 hover:border-indigo-200 hover:shadow-md hover:-translate-y-0.5",
          className,
        ),
      )}
      {...props}
    >
      {children}
    </div>
  );
}
