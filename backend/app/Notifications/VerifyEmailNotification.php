<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class VerifyEmailNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $verifyUrl,
        public readonly string $recipientName,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Verifica tu correo de STADIO')
            ->greeting('Hola '.$this->recipientName)
            ->line('Pulsa el siguiente enlace para verificar tu correo electrónico en STADIO.')
            ->action('Verificar correo', $this->verifyUrl)
            ->line('Si no has solicitado esta verificación, puedes ignorar este correo.');
    }
}
