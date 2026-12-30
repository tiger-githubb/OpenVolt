import { cn } from "cn";
import * as React from "react";

function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    // Le champ visé est donné par la page, avec `htmlFor`.
    // eslint-disable-next-line jsx-a11y-x/label-has-associated-control
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-base leading-snug font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Label };
