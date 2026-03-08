import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    Razorpay: any;
  }
}

@Component({
  selector: 'app-subscription',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './subscription.component.html',
  styleUrls: ['./subscription.component.css'],
})
export class SubscriptionComponent implements OnInit {

  constructor() {}

  ngOnInit() {
    this.loadRazorpayScript();
  }

  private loadRazorpayScript(): void {
    if (!document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.head.appendChild(script);
    }
  }

  upgradeToPremium(): void {
    const Razorpay = (window as any).Razorpay;

    if (!Razorpay) {
      alert('Payment gateway is loading. Please try again in a moment.');
      return;
    }

    const options = {
      key: environment.razorpayKeyId,
      amount: 29900, // ₹299 in paise
      currency: 'INR',
      name: 'MathMagic',
      description: 'Premium Plan - Monthly Subscription',
      image: '/assets/logo.png',
      handler: function (response: any) {
        console.log('Payment successful:', response);
        // Handle successful payment
        alert('Payment successful! Welcome to Premium!');
      },
      prefill: {
        name: '',
        email: '',
        contact: ''
      },
      notes: {
        address: '',
        plan: 'premium'
      },
      theme: {
        color: '#f59e0b'
      }
    };

    const rzp = new Razorpay(options);
    rzp.open();
  }
}
