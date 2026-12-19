import { seoHead } from "@/utils/seo";
import { createFileRoute } from "@tanstack/react-router";
import { Dialog } from "@shadcn/ui/components/dialog";
import { LoginContent } from "@/components/auth-form";
import { m } from "@/paraglide/messages";
import { localizeHref } from "@/paraglide/runtime";

function Login() {
  return (
    <Dialog
      defaultOpen
      onOpenChange={(open) => {
        if (!open) location.replace(localizeHref("/"));
      }}
    >
      <LoginContent />
    </Dialog>
  );
}

export const Route = createFileRoute("/login")({
  head: () => seoHead("/login", { title: m["auth.signin"](), indexable: false }),
  component: Login,
});
