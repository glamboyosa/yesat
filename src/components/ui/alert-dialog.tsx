'use client'

import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog'
import { cn } from '@/lib/utils'

export const AlertDialog = AlertDialogPrimitive.Root

export const AlertDialogTrigger = AlertDialogPrimitive.Trigger

export const AlertDialogClose = AlertDialogPrimitive.Close

export const AlertDialogContent = ({
  className,
  ...props
}: AlertDialogPrimitive.Popup.Props) => (
  <AlertDialogPrimitive.Portal>
    <AlertDialogPrimitive.Backdrop className="fixed inset-0 bg-foreground/55 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
    <AlertDialogPrimitive.Popup
      data-slot="alert-dialog-content"
      className={cn(
        'fixed top-1/2 left-1/2 grid w-[calc(100%-40px)] max-w-[420px] -translate-1/2 gap-3 rounded-[10px] bg-popover p-7 text-popover-foreground transition-[opacity,scale] duration-200 ease-out data-ending-style:scale-[0.96] data-ending-style:opacity-0 data-starting-style:scale-[0.96] data-starting-style:opacity-0',
        className,
      )}
      {...props}
    />
  </AlertDialogPrimitive.Portal>
)

export const AlertDialogTitle = ({
  className,
  ...props
}: AlertDialogPrimitive.Title.Props) => (
  <AlertDialogPrimitive.Title
    className={cn('text-subtitle condensed', className)}
    {...props}
  />
)

export const AlertDialogDescription = AlertDialogPrimitive.Description
