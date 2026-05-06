import { Constant } from "../../../Scripts/Utils/Constant";
import CryptoJS  from "../UI/Common/Js/crypto-js.min.js";
import securityJS  from '../UI/Common/Js/security.js';
import { DataUtil } from "./DataUtil";
import { LocalStorageUtil } from "./LocalStorageUtil";

/**
 * 一些常用的加解密方法
 */
export class EncryptUtil{
    /**
     * AES 加密
     * @param message 
     * @returns 
     */
    public static AesEncrypt(message: string): string { 
        var encrypt = CryptoJS.AES.encrypt(message, CryptoJS.enc.Utf8.parse(Constant.aesKey), {
            mode: CryptoJS.mode.ECB,
            padding: CryptoJS.pad.Pkcs7
          }).toString();
        return encrypt;
    }

    /**
     * AES 解密
     * @param encrypt 
     * @returns 
     */
    public static AesDecrypt(encrypt: string): string {
        var decrypt = CryptoJS.AES.decrypt(encrypt, CryptoJS.enc.Utf8.parse(Constant.aesKey), {
            mode: CryptoJS.mode.ECB,
            padding: CryptoJS.pad.Pkcs7
          }).toString(CryptoJS.enc.Utf8);          
        return decrypt;
    }

    /**
     * RSA 加密
     * @param message 
     */
    public static RsaEncrypt(message: string): string{
        let data = encodeURIComponent(message);
        data = securityJS.RSAUtils.encryptedString(Constant.rsaKey, data);
        return data;
    }

    /**
     * RSA 解密
     * @param encrypt 
     */
    public static RsaDecrypt(encrypt: string): string{
        let data = securityJS.RSAUtils.decryptedString(Constant.rsaKey, encrypt);
        data = decodeURIComponent(data);
        return data;
    }

/**
     * Returns a hex string of the SHA‑256 digest.
     *
     * @param plain - the raw password typed by the user
     */
    public static sha256Hex(plain: string): string {
        return CryptoJS.SHA256(plain).toString(CryptoJS.enc.Hex);
    }


}