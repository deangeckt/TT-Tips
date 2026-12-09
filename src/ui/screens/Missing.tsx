export function Missing({ what, action }: { what: string; action: { label: string; href: string } }) {
  return (
    <div class="screen missing">
      <p>{what}</p>
      <a class="btn" href={action.href}>{action.label}</a>
    </div>
  );
}
