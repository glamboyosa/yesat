export const FormError = ({ children }: { children: string }) => (
  <p role="alert" className="font-semibold text-destructive" hidden={!children}>
    {children}
  </p>
)
