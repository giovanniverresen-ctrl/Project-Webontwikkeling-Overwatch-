import { ObjectId } from "mongodb"

export interface Characters {
    _id?: ObjectId,
    id: string,
    alias: string, // 2
    bio: string, // 3
    base_hp: number, // 5
    is_original_hero: boolean, // 7
    release_date: string, // 8
    portrait_url: string,  // 1
    role: string, // 4
    abilities: string[], // 6
    home_region: Regions // 9 als link
}

export interface Regions {
    _id?: ObjectId,
    id : string,
    name: string,
    country: string,
    type: string
}

export interface User {
    _id?: ObjectId,
    username: string,
    password?: string,
    role: "ADMIN" | "USER";
}

export interface FlashMessage {
    type: "error" | "success",
    message : string;
}