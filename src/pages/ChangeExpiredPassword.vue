<template>
    <q-page class="flex flex-center">
        <div
            class="q-col-gutter-y-lg"
            style=""
        >
            <transition
                appear
                enter-active-class="animated slideInDown"
            >
                <sipwise-logo
                    key="sipwise-logo"
                    style="width: 300px"
                />
            </transition>
            <transition
                appear
                enter-active-class="animated slideInUp"
            >
                <q-form key="sipwise-login-form">
                    <q-banner
                        dense
                        inline-actions
                        class="text-white text-center bg-red-14 q-mb-md"
                    >
                        {{ $t('Your password has expired') }}
                    </q-banner>

                    <div
                        id="login-title"
                        class="text-h5 text-center q-pa-md"
                    >
                        {{ $t('Create New Password') }}
                    </div>

                    <div
                        v-if="validationGuidelines && validationGuidelines.length > 0"
                        inline-actions
                        class="q-mb-md q-pa-md"
                    >
                        <p>{{ $t('Suggested password format:') }}</p>
                        <q-item
                            v-for="(message, index) in validationGuidelines"
                            :key="index"
                            dense
                        >
                            <q-item-section>
                                <span>
                                    <q-icon
                                        name="lock"
                                        size="1em"
                                        class="q-pa-xs"
                                    /> {{ message }}
                                </span>
                            </q-item-section>
                        </q-item>
                    </div>

                    <aui-input-username
                        v-model.trim="username"
                        outlined
                        :label="$t('Username')"
                        data-cy="username-field"
                        :error="v$.username.$errors.length > 0"
                        :error-message="$errMsg(v$.username.$errors)"
                        @keyup.enter="changePasswordAction"
                    />

                    <aui-input-password
                        v-model.trim="password"
                        outlined
                        :label="$t('Current Password')"
                        data-cy="current-password-field"
                        :error="v$.password.$errors.length > 0"
                        :error-message="$errMsg(v$.password.$errors)"
                        @keyup.enter="changePasswordAction"
                    />

                    <q-input
                        v-if="otpRequired"
                        v-model.trim="otp"
                        outlined
                        label-color="primary"
                        autocomplete="one-time-code"
                        :label="$t('OTP Code')"
                        :hint="$t('Use the Authenticator app to generate the verification code.')"
                        data-cy="otp-code"
                        :error="v$.otp.$errors.length > 0"
                        :error-message="$errMsg(v$.otp.$errors)"
                        @keyup.enter="changePasswordAction"
                    >
                        <template
                            #prepend
                        >
                            <q-icon
                                name="password"
                                color="primary"
                            />
                        </template>
                    </q-input>

                    <aui-input-scored-password
                        v-model.trim="newPassword"
                        outlined
                        clearable
                        label-color="primary"
                        autocomplete="new-password"
                        :label="$t('New Password')"
                        data-cy="password-field"
                        :show-password="false"
                        :error="v$.newPassword.$errors.length > 0"
                        :error-message="$errMsg(v$.newPassword.$errors)"
                        @score="strengthMeterScoreUpdate"
                        @keyup.enter="changePasswordAction"
                    />

                    <aui-input-password
                        v-model.trim="passwordRetype"
                        outlined
                        clearable
                        :label="$t('Password Retype')"
                        data-cy="password-retype-field"
                        autocomplete="new-password"
                        :error="v$.passwordRetype.$errors.length > 0"
                        :error-message="$errMsg(v$.passwordRetype.$errors)"
                        @keyup.enter="changePasswordAction"
                    />
                    <div class="row justify-center">
                        <q-btn
                            data-cy="sign-in"
                            unelevated
                            color="primary"
                            icon="arrow_forward"
                            :label="$t('Change password')"
                            :loading="isPasswordChangeRequesting"
                            :disable="isPasswordChangeRequesting"
                            @click="changePasswordAction"
                        />
                    </div>
                </q-form>
            </transition>
        </div>
    </q-page>
</template>

<script>
import useValidate from '@vuelidate/core'
import { required, requiredIf } from '@vuelidate/validators'
import SipwiseLogo from 'components/SipwiseLogo'
import AuiInputPassword from 'components/input/AuiInputPassword'
import AuiInputScoredPassword from 'components/input/AuiInputScoredPassword'
import AuiInputUsername from 'components/input/AuiInputUsername'
import { showGlobalErrorMessage, showGlobalSuccessMessage } from 'src/helpers/ui'
import { PATH_LOGIN } from 'src/router/common'
import { mapWaitingActions } from 'vue-wait'
import { mapActions, mapGetters, mapState } from 'vuex'

export default {
    name: 'ChangeExpiredPassword',
    components: {
        AuiInputPassword,
        AuiInputScoredPassword,
        AuiInputUsername,
        SipwiseLogo
    },
    data () {
        return {
            v$: useValidate(),
            username: '',
            password: '',
            otp: '',
            otpRequired: false,
            newPassword: '',
            passwordStrengthScore: null,
            passwordRetype: '',
            validationGuidelines: {}
        }
    },
    validations () {
        return {
            username: {
                required
            },
            password: {
                required
            },
            otp: {
                required: requiredIf(() => this.otpRequired)
            },
            newPassword: {
                required
            },
            passwordRetype: {
                sameAsPassword (val) {
                    return val === this.newPassword
                }
            }
        }
    },
    computed: {
        ...mapState('user', [
            'expiredPasswordLogin',
            'passwordChangeState'
        ]),
        isPasswordChangeRequesting () {
            return this.passwordChangeState === 'requesting'
        },
        ...mapGetters('user', [
            'passwordChangeError',
            'hasPasswordChangeSucceeded',
            'hasPasswordChangeFailed'
        ])
    },
    watch: {
        hasPasswordChangeSucceeded (value) {
            if (value) {
                showGlobalSuccessMessage(this.$t('Password changed successfully'))
                this.redirectToLogin()
            }
        },
        hasPasswordChangeFailed (value) {
            if (value) {
                if (this.passwordChangeError === 'Invalid OTP') {
                    this.otpRequired = true
                }
                showGlobalErrorMessage(this.passwordChangeError)
            }
        }
    },
    created () {
        this.username = this.expiredPasswordLogin?.username || ''
        this.otpRequired = this.expiredPasswordLogin?.otpRequired || false
    },
    async mounted () {
        const customGuidelines = await this.fetchPreLoginPasswordInfo()
        this.validationGuidelines = this.formatValidationGuidelines(customGuidelines)
    },
    methods: {
        ...mapWaitingActions('user', [
            'fetchPreLoginPasswordInfo'
        ]),
        ...mapActions('user', [
            'passwordChange'
        ]),
        strengthMeterScoreUpdate (score) {
            this.passwordStrengthScore = score
        },
        async changePasswordAction () {
            this.v$.$touch()
            if (this.v$.$errors.length === 0) {
                return this.passwordChange({
                    username: this.username,
                    password: this.password,
                    otp: this.otpRequired ? this.otp : undefined,
                    newPassword: this.newPassword
                })
            }
        },
        formatValidationGuidelines (validationRulesObject) {
            const guidelines = []
            for (const rule in validationRulesObject) {
                switch (rule) {
                    case 'min_length':
                        guidelines.push(`Minimum ${validationRulesObject[rule]} characters long.`)
                        break
                    case 'max_length':
                        guidelines.push(`Maximum ${validationRulesObject[rule]} characters long.`)
                        break
                    case 'musthave_digit':
                        guidelines.push(`Contains a minimum of ${validationRulesObject[rule]} digits.`)
                        break
                    case 'musthave_lowercase':
                        guidelines.push(`Contains a minimum of ${validationRulesObject[rule]} lowercases.`)
                        break
                    case 'musthave_specialchar':
                        guidelines.push(`Contains a minimum of ${validationRulesObject[rule]} special characters.`)
                        break
                    case 'musthave_uppercase':
                        guidelines.push(`Contains a minimum of ${validationRulesObject[rule]} uppercases.`)
                        break
                    default:
                }
            }

            return guidelines
        },
        redirectToLogin () {
            this.$router.push({ path: PATH_LOGIN })
        }
    }
}
</script>
