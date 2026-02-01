import { Icon } from '@gravity-ui/uikit';
import { Button } from "@/components/rplus-ui/Button";
import { ArrowLeft as ArrowLeftIcon } from '@gravity-ui/icons';
import { AuthStep } from '../logic';

interface AuthHeaderProps {
    step: AuthStep;
    identifier: string;
    onBack: () => void;
    onCancel: () => void;
    sysRecoveryEmailMask?: string;
}

export const AuthHeader = ({ step, identifier, onBack, onCancel, sysRecoveryEmailMask }: AuthHeaderProps) => {
    const headerTitle =
        step === "identifier"
            ? "Вход в систему"
            : step === "otp"
                ? "Подтверждение"
                : step === "sys_change_password"
                    ? "Доброе пожаловать"
                    : step === "sys_setup_email"
                        ? "Резервный email"
                        : step === "sys_setup_2fa"
                            ? "Настройка 2FA"
                            : step === "sys_enter_totp"
                                ? "Введите код 2FA"
                                : step === "sys_recovery"
                                    ? "Восстановление доступа"
                                    : "Подтверждение";

    const headerSubtitle =
        step === "identifier"
            ? "Введите телефон, email или логин"
            : step === "otp"
                ? `Код отправлен на ${identifier}`
                : step === "sys_change_password"
                    ? "Для безопасности настройте логин, email для восстановления и новый пароль. "
                    : step === "sys_setup_email"
                        ? "Укажите email для восстановления доступа"
                        : step === "sys_setup_2fa"
                            ? "Сканируйте QR‑код и введите 6‑значный код"
                            : step === "sys_enter_totp"
                                ? "Введите 6‑значный код из приложения‑аутентификатора"
                                : step === "sys_recovery"
                                    ? `Введите код из письма (${sysRecoveryEmailMask || "email"})`
                                    : "";

    return (
        <div className={`${step === "sys_change_password" ? "mb-4" : "mb-6"} w-full flex flex-col`}>
            {step === "otp" && (
                <div className="w-full flex justify-start mb-2">
                    <Button
                        view="flat"
                        size="l"
                        onClick={onBack}
                        className="!pl-0 pr-4 w-auto clean-back-button hover:text-primary transition-colors"
                        style={{ minWidth: "fit-content" }}
                    >
                        <Icon data={ArrowLeftIcon} size={16} />
                        <span className="ml-2">Назад</span>
                    </Button>
                </div>
            )}
            {step !== "identifier" && step !== "otp" && step !== "sys_change_password" && step !== "sys_setup_2fa" && (
                <div className="w-full flex justify-start mb-2">
                    <Button
                        view="flat"
                        size="l"
                        onClick={onCancel}
                        className="!pl-0 pr-4 w-auto clean-back-button hover:text-primary transition-colors"
                        style={{ minWidth: "fit-content" }}
                    >
                        <Icon data={ArrowLeftIcon} size={16} />
                        <span className="ml-2">Отмена</span>
                    </Button>
                </div>
            )}
            <div className="text-center w-full">
                <h1 className="text-[22px] font-bold text-foreground tracking-tight mb-1">
                    {headerTitle}
                </h1>
                <p className="text-[13px] text-foreground/50 leading-snug font-medium">
                    {headerSubtitle}
                </p>
            </div>
        </div>
    );
};
