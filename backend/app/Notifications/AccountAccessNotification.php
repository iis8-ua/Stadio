<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AccountAccessNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $activationUrl,
        public readonly string $recipientName,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Activa tu cuenta de STADIO')
            ->greeting('Hola '.$this->recipientName)
            ->line('Se ha creado una cuenta de acceso para ti en STADIO.')
            ->action('Activar cuenta', $this->activationUrl)
            ->line('Desde ese enlace podrás establecer tu contraseña. Si no esperabas este correo, puedes ignorarlo.');
    }
}
