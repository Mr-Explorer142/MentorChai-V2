@component('mail::message')
# Verify your email address

@if ($userName)
Hi {{ $userName }},
@else
Hi,
@endif

Thanks for signing up for MentorChai. Use the verification code below to confirm your email address:

<div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; text-align: center; margin: 24px 0;">
{{ $code }}
</div>

This code expires in **5 minutes**. If you did not create a MentorChai account, you can ignore this email.

Thanks,<br>
{{ config('app.name') }}
@endcomponent
