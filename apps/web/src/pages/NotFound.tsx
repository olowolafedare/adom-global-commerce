import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { AdomLogo } from "@/components/AdomLogo";
import { Link } from "react-router";

export default function NotFound() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className="adom-topo flex min-h-screen flex-col items-center justify-center bg-primary px-4 text-center text-primary-foreground"
    >
      <AdomLogo className="h-14 w-14" />
      <h1 className="mt-6 font-display text-6xl font-extrabold">404</h1>
      <p className="mt-2 max-w-sm text-primary-foreground/85">
        This trail doesn't exist on the map. Let's get you back to basecamp.
      </p>
      <div className="mt-6 flex gap-3">
        <Button
          className="bg-adom-amber font-bold text-adom-deep hover:bg-adom-amber/90"
          asChild
        >
          <Link to="/">Back to basecamp</Link>
        </Button>
        <Button
          variant="outline"
          className="border-primary-foreground/35 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20"
          asChild
        >
          <Link to="/shop">Browse the market</Link>
        </Button>
      </div>
    </motion.div>
  );
}
