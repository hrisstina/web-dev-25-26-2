import { Component } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  ValidatorFn,
  AbstractControl
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';

import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { Select } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

type UserRow = { firstName: string; lastName: string; email: string; university: string };

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    ReactiveFormsModule,
    // PrimeNG
    InputTextModule,
    ButtonModule,
    MessageModule,
    TableModule,
    Select,               // v20 standalone Select
    ToastModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  registrationForm: FormGroup;

  // Разрешени email домейни
  allowedDomains = [
    '@edu.com',
    '@university.edu',
    '@harvard.edu',
    '@stanford.edu',
    '@mit.edu',
    '@oxford.ac.uk',
    '@cambridge.ac.uk',
    '@yale.edu',
    '@princeton.edu',
    '@abv.bg'
  ];

  users: UserRow[] = [
    
  ];

  universities = [
    { label: 'Harvard University', value: 'Harvard University' },
    { label: 'Stanford University', value: 'Stanford University' },
    { label: 'MIT', value: 'MIT' },
    { label: 'Oxford University', value: 'Oxford University' },
    { label: 'Cambridge University', value: 'Cambridge University' },
    { label: 'Yale University', value: 'Yale University' },
    { label: 'Princeton University', value: 'Princeton University' }
  ];

  constructor(
    private fb: FormBuilder,
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) {
    this.registrationForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName:  ['', [Validators.required, Validators.minLength(2)]],
      email:     ['', [Validators.required, Validators.email, this.allowedDomainValidator(this.allowedDomains)]],
      university:['',  [Validators.required]]
    });

    // При промяна на email чистим грешката "duplicate", ако има такава
    this.registrationForm.get('email')?.valueChanges.subscribe(() => {
      const emailControl = this.registrationForm.get('email');
      if (emailControl?.errors?.['duplicate']) {
        const errors = { ...emailControl.errors };
        delete errors['duplicate'];
        emailControl.setErrors(Object.keys(errors).length === 0 ? null : errors);
      }
    });
  }

  /** Custom validator: email трябва да завършва с един от allowedDomains */
  allowedDomainValidator(domains: string[]): ValidatorFn {
    return (control: AbstractControl) => {
      const val = (control.value ?? '').toString().toLowerCase();
      if (!val) return null; // required ще се погрижи за празно
      const ok = domains.some(d => val.endsWith(d.toLowerCase()));
      return ok ? null : { invalidDomain: true };
    };
  }

  onSubmit() {
    if (this.registrationForm.invalid) {
      this.registrationForm.markAllAsTouched();
      return;
    }

    const newUser = this.registrationForm.value as UserRow;

    // Проверка за дублиран email
    const duplicate = this.users.some(u => u.email.toLowerCase() === newUser.email.toLowerCase());
    if (duplicate) {
      this.registrationForm.get('email')?.setErrors({ ...(this.registrationForm.get('email')?.errors || {}), duplicate: true });
      this.messageService.add({
        severity: 'error',
        summary: 'Duplicate Email',
        detail: 'This email is already registered. Please use a different email address.'
      });
      return;
    }

    this.users = [...this.users, newUser];

    this.messageService.add({
      severity: 'success',
      summary: 'User Added',
      detail: `${newUser.firstName} ${newUser.lastName} has been added successfully.`
    });

    this.registrationForm.reset();
  }

  getFieldError(fieldName: string): string {
    const field = this.registrationForm.get(fieldName);
    if (field?.touched && field.invalid) {
      if (field.errors?.['required']) return 'This field is required';
      if (field.errors?.['minlength']) return 'Minimum length is 2 characters';
      if (field.errors?.['email']) return 'Please enter a valid email';
      if (field.errors?.['invalidDomain']) return 'Email domain not allowed. Please use an educational domain.';
      if (field.errors?.['duplicate']) return 'This email is already registered. Please use a different email address.';
    }
    return '';
  }

  removeUser(index: number): void {
    const user = this.users[index];

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${user.firstName} ${user.lastName}?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger p-button-text',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.users.splice(index, 1);
        this.users = [...this.users]; // trigger change detection
        this.messageService.add({
          severity: 'success',
          summary: 'User Deleted',
          detail: `${user.firstName} ${user.lastName} (${user.email}) has been deleted successfully.`
        });
      },
      reject: () => {
        this.messageService.add({
          severity: 'info',
          summary: 'Cancelled',
          detail: 'Delete operation cancelled'
        });
      }
    });
  }
}
