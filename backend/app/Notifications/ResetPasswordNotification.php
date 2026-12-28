<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ResetPasswordNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $resetUrl,
        public readonly string $recipientName,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Restablece tu contraseña de STADIO')
            ->greeting('Hola '.$this->recipientName)
            ->line('Hemos recibido una solicitud para restablecer la contraseña de tu cuenta de STADIO.')
            ->action('Restablecer contraseña', $this->resetUrl)
            ->line('Si no has solicitado este cambio, puedes ignorar este correo.');
    }
}
