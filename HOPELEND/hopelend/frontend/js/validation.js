// ===================================
// FORM VALIDATION MODULE
// ===================================

// Email validation
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Password validation
function validatePassword(password) {
    // At least 6 characters
    return password && password.length >= 6;
}

// Password strength checker
function getPasswordStrength(password) {
    let strength = 0;
    
    if (!password) return { score: 0, text: 'Too weak', color: '#ef4444' };
    
    // Length
    if (password.length >= 8) strength += 1;
    if (password.length >= 12) strength += 1;
    
    // Contains lowercase
    if (/[a-z]/.test(password)) strength += 1;
    
    // Contains uppercase
    if (/[A-Z]/.test(password)) strength += 1;
    
    // Contains numbers
    if (/[0-9]/.test(password)) strength += 1;
    
    // Contains special characters
    if (/[^a-zA-Z0-9]/.test(password)) strength += 1;

    if (strength <= 2) {
        return { score: strength, text: 'Weak', color: '#ef4444' };
    } else if (strength <= 4) {
        return { score: strength, text: 'Medium', color: '#f59e0b' };
    } else {
        return { score: strength, text: 'Strong', color: '#10b981' };
    }
}

// Phone number validation
function validatePhone(phone) {
    // Basic phone validation (10-15 digits)
    const phoneRegex = /^[\d\s\-\+\(\)]{10,15}$/;
    return phoneRegex.test(phone);
}

// Required field validation
function validateRequired(value) {
    return value && value.trim().length > 0;
}

// Number validation
function validateNumber(value) {
    return !isNaN(value) && value !== '';
}

// Number range validation
function validateRange(value, min, max) {
    const num = parseFloat(value);
    return !isNaN(num) && num >= min && num <= max;
}

// Min length validation
function validateMinLength(value, minLength) {
    return value && value.length >= minLength;
}

// Max length validation
function validateMaxLength(value, maxLength) {
    return value && value.length <= maxLength;
}

// Date validation
function validateDate(dateString) {
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
}

// Future date validation
function validateFutureDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    return date > now;
}

// Past date validation
function validatePastDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    return date < now;
}

// URL validation
function validateURL(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

// Match validation (e.g., password confirmation)
function validateMatch(value1, value2) {
    return value1 === value2;
}

// Credit card validation (Luhn algorithm)
function validateCreditCard(cardNumber) {
    const cleaned = cardNumber.replace(/\s/g, '');
    
    if (!/^\d{13,19}$/.test(cleaned)) {
        return false;
    }

    let sum = 0;
    let isEven = false;

    for (let i = cleaned.length - 1; i >= 0; i--) {
        let digit = parseInt(cleaned[i]);

        if (isEven) {
            digit *= 2;
            if (digit > 9) {
                digit -= 9;
            }
        }

        sum += digit;
        isEven = !isEven;
    }

    return sum % 10 === 0;
}

// SSN validation (US format)
function validateSSN(ssn) {
    const ssnRegex = /^\d{3}-?\d{2}-?\d{4}$/;
    return ssnRegex.test(ssn);
}

// Zip code validation (US format)
function validateZipCode(zip) {
    const zipRegex = /^\d{5}(-\d{4})?$/;
    return zipRegex.test(zip);
}

// Real-time validation helper
function setupRealtimeValidation(inputId, validationFn, errorMessage) {
    const input = document.getElementById(inputId);
    const errorElement = document.getElementById(inputId + 'Error');

    if (!input) return;

    input.addEventListener('blur', function() {
        const value = input.value;
        
        if (!validationFn(value)) {
            input.classList.add('error');
            input.classList.remove('success');
            if (errorElement) {
                errorElement.textContent = errorMessage;
            }
        } else {
            input.classList.remove('error');
            input.classList.add('success');
            if (errorElement) {
                errorElement.textContent = '';
            }
        }
    });

    input.addEventListener('input', function() {
        if (input.classList.contains('error')) {
            if (validationFn(input.value)) {
                input.classList.remove('error');
                input.classList.add('success');
                if (errorElement) {
                    errorElement.textContent = '';
                }
            }
        }
    });
}

// Password strength indicator
function setupPasswordStrength(passwordInputId, strengthIndicatorId) {
    const passwordInput = document.getElementById(passwordInputId);
    const strengthIndicator = document.getElementById(strengthIndicatorId);

    if (!passwordInput || !strengthIndicator) return;

    passwordInput.addEventListener('input', function() {
        const strength = getPasswordStrength(passwordInput.value);
        
        strengthIndicator.innerHTML = `
            <div style="display: flex; gap: 4px; margin-bottom: 4px;">
                ${[1, 2, 3, 4, 5, 6].map(i => `
                    <div style="flex: 1; height: 4px; background: ${i <= strength.score ? strength.color : '#e5e7eb'}; border-radius: 2px;"></div>
                `).join('')}
            </div>
            <div style="font-size: 0.75rem; color: ${strength.color};">
                Password strength: ${strength.text}
            </div>
        `;
    });
}

// Form validation helper
function validateForm(formId, rules) {
    const form = document.getElementById(formId);
    if (!form) return false;

    let isValid = true;
    const errors = {};

    for (const [fieldName, validationRules] of Object.entries(rules)) {
        const input = form.elements[fieldName];
        if (!input) continue;

        const value = input.value;

        for (const rule of validationRules) {
            if (rule.type === 'required' && !validateRequired(value)) {
                errors[fieldName] = rule.message || 'This field is required';
                isValid = false;
                break;
            }

            if (rule.type === 'email' && value && !validateEmail(value)) {
                errors[fieldName] = rule.message || 'Please enter a valid email';
                isValid = false;
                break;
            }

            if (rule.type === 'password' && !validatePassword(value)) {
                errors[fieldName] = rule.message || 'Password must be at least 6 characters';
                isValid = false;
                break;
            }

            if (rule.type === 'phone' && value && !validatePhone(value)) {
                errors[fieldName] = rule.message || 'Please enter a valid phone number';
                isValid = false;
                break;
            }

            if (rule.type === 'number' && value && !validateNumber(value)) {
                errors[fieldName] = rule.message || 'Please enter a valid number';
                isValid = false;
                break;
            }

            if (rule.type === 'range' && value && !validateRange(value, rule.min, rule.max)) {
                errors[fieldName] = rule.message || `Value must be between ${rule.min} and ${rule.max}`;
                isValid = false;
                break;
            }

            if (rule.type === 'minLength' && value && !validateMinLength(value, rule.length)) {
                errors[fieldName] = rule.message || `Minimum length is ${rule.length} characters`;
                isValid = false;
                break;
            }

            if (rule.type === 'match' && value !== form.elements[rule.field].value) {
                errors[fieldName] = rule.message || 'Fields do not match';
                isValid = false;
                break;
            }
        }

        // Display errors
        const errorElement = document.getElementById(fieldName + 'Error');
        if (errors[fieldName]) {
            input.classList.add('error');
            input.classList.remove('success');
            if (errorElement) {
                errorElement.textContent = errors[fieldName];
            }
        } else if (value) {
            input.classList.remove('error');
            input.classList.add('success');
            if (errorElement) {
                errorElement.textContent = '';
            }
        }
    }

    return { isValid, errors };
}

// Export validation functions
window.validation = {
    validateEmail,
    validatePassword,
    getPasswordStrength,
    validatePhone,
    validateRequired,
    validateNumber,
    validateRange,
    validateMinLength,
    validateMaxLength,
    validateDate,
    validateFutureDate,
    validatePastDate,
    validateURL,
    validateMatch,
    validateCreditCard,
    validateSSN,
    validateZipCode,
    setupRealtimeValidation,
    setupPasswordStrength,
    validateForm
};

console.log('Validation module loaded');
