import { _decorator, Component, Node, CharacterController, v3, CapsuleCharacterController, CameraComponent, Camera, EventKeyboard, Input, input, Vec3, animation } from 'cc';
import { BattleData } from './Utils/BattleData';
import { OptType } from './enums/OptType';
import { BattleManager } from './Managers/BattleManager';
import { TeamType2 } from './enums/TeamType2';
import { NetConfig } from '../../Network/NetConfig';
import { BattleGlobal } from './Utils/BattleGlobal';
import { KeyCode } from 'cc';
const { ccclass, property } = _decorator;

/**
 * 键盘控制
 */
@ccclass('KeyboardControl')
export class KeyboardControl extends Component {

    private currentChar: string;  //当前方向字符
    private degree: number = -1;
    start() {
        //键盘按下事件
        input.on(Input.EventType.KEY_DOWN, this.down, this)
        //键盘抬起事件
        input.on(Input.EventType.KEY_UP, this.up, this)
    }

    public down(event: EventKeyboard) {
        let char = String.fromCharCode(event.keyCode);
        let isCanDown: boolean = false;
        if (event.keyCode == KeyCode.KEY_W || event.keyCode == KeyCode.KEY_A || event.keyCode == KeyCode.KEY_S || event.keyCode == KeyCode.KEY_D) {
            isCanDown = true;
        }
        if (!isCanDown) {
            return;
        }
        if (!this.currentChar) {
            this.currentChar = char;
        } else if (this.currentChar.length == 1) {
            if ((this.currentChar == char) ||
                (this.currentChar == 'W' && char == 'S') || (this.currentChar == 'S' && char == 'W') ||
                (this.currentChar == 'A' && char == 'D') || (this.currentChar == 'D' && char == 'A')) {
                this.currentChar = char;
            } else {
                this.currentChar += char;
            }
        }
        this.downHandle();
    }


    public downHandle() {
        let char = this.currentChar;

        this.degree = -1;
        let currentCharacter = BattleManager.Instance?.currentCharacter;
        if (!currentCharacter) {
            return;
        }
        // //console.log('键盘按下 char:', char)
        if (char == 'W') {
            this.degree = 225;
        } else if (char == 'A') {
            this.degree = 315;
        } else if (char == 'S') {
            this.degree = 45;
        } else if (char == 'D') {
            this.degree = 135;
        } else if (char == 'WA' || char == 'AW') {
            this.degree = 270;
        } else if (char == 'WD' || char == 'DW') {
            this.degree = 180;
        } else if (char == 'SA' || char == 'AS') {
            this.degree = 0;
        } else if (char == 'SD' || char == 'DS') {
            this.degree = 90;
        }

        // if (char == 'W') {
        //     this.degree = 180;
        // } else if (char == 'A') {
        //     this.degree = 270;
        // } else if (char == 'S') {
        //     this.degree = 0;
        // } else if (char == 'D') {
        //     this.degree = 90;
        // } else if (char == 'WA' || char == 'AW') {
        //     this.degree = 225;
        // } else if (char == 'WD' || char == 'DW') {
        //     this.degree = 135;
        // } else if (char == 'SA' || char == 'AS') {
        //     this.degree = 315;
        // } else if (char == 'SD' || char == 'DS') {
        //     this.degree = 45;
        // }
    }

    public up(event: EventKeyboard) {
        // //console.log('up键盘抬起')
        this.degree = -1;
        if (!this.currentChar || this.currentChar.length == 1) {
            this.currentChar = '';
        } else {
            let char = String.fromCharCode(event.keyCode);
            this.currentChar = this.currentChar.replace(char, '');
            this.downHandle();
        }
    }

    update(dt: number) {
        if (this.degree == -1) {
            return;
        }
        //封装操作
        if (!BattleData.frameHandle.opt || BattleData.frameHandle.opt == OptType.Rocker) {
            BattleData.frameHandle.opt = OptType.Rocker;
            BattleData.frameHandle.optValue1 = BattleGlobal.AngleRangeHandle(this.degree);  //角度
        }
    }

    onDestroy() {
        this.currentChar = '';
    }


}