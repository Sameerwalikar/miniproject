"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./role-card.module.css";

export interface RoleCardProps {
  role: "sender" | "receiver";
  imageSrc: string;
  name: string;
  description: string;
  href: string;
}

export function RoleCard({
  role,
  imageSrc,
  name,
  description,
  href,
}: RoleCardProps) {
  return (
    <Link href={href} className={styles.cardWrapper} aria-label={`${name}: ${description}`}>
      <div className={styles.card}>
        {/* Profile Area */}
        <div className={styles.profilePic}>
          <Image
            src={imageSrc}
            alt={name}
            fill
            sizes="280px"
            priority
          />
        </div>

        {/* Bottom Panel */}
        <div className={styles.bottomPanel}>
          {/* Default state single line at bottom */}
          <div className={styles.defaultLabel}>
            <span>{name}</span>
          </div>

          {/* Hover revealed content */}
          <div className={styles.hoverContent}>
            <div className={styles.nameLine}>{name}</div>
            <div className={styles.descriptionLine}>{description}</div>
            <div className={styles.ctaLine}>Click anywhere to continue &rarr;</div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default RoleCard;
