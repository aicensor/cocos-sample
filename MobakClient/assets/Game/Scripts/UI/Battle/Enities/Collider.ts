import { _decorator, CCInteger, Component, Node, CCFloat, BoxCollider, ITriggerEvent, MeshCollider, Mesh, RigidBody, Vec3, CapsuleCollider, CapsuleCharacterController,  } from "cc";
import { Creature } from "./Creature";
const { ccclass, property } = _decorator

@ccclass('Collider')
export class Collider extends Component {
    public Owner : Creature;
    private rigidBody : RigidBody;

    // public constructor(owner : Creature) {
    //     super();
    //     this.Owner = owner;
    // }

    public setOwner(owner : Creature) {
        this.Owner = owner;
    }

    public start () {
        let collider = this.node.getComponent(CapsuleCollider);
        collider.on('onTriggerStay', this.onTriggerStay, this);

        let controlScript = this.node.getComponent(CapsuleCharacterController);

        this.rigidBody = this.node.getComponent(RigidBody);
        let velocity = new Vec3(1, 0, 1);
        this.rigidBody.setLinearVelocity(velocity);
    }
    
    private onTriggerStay (event: ITriggerEvent) {
        // this.Owner.renderPosition = this.Owner.node.parent.worldPosition;
        // console.log('meet collider username : ', this.Owner.user.username);
        console.log('collider : ', event.type, event);
    }
}